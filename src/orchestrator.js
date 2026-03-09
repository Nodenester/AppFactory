import { writeStatus, logActivity } from './heartbeat.js';
import { readMemory, writeMemory, updateMemory, getAllMemory } from './memory.js';
import { runAgent, selectModel } from './agent.js';
import { sendNotification, receiveMessages, NOTIFY } from './ntfy.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join } from 'path';

const DATA_DIR = process.env.DATA_DIR || process.cwd();
const startTime = Date.now();
let cycleCount = 0;

function loadConfig() {
  const configPath = join(DATA_DIR, 'config.json');
  const defaultPath = join(DATA_DIR, 'config', 'default.json');
  try {
    return JSON.parse(readFileSync(configPath, 'utf-8'));
  } catch {
    try {
      return JSON.parse(readFileSync(defaultPath, 'utf-8'));
    } catch {
      return { orchestrator: { cycleIntervalMinutes: 5, dryRun: false, maxAppsInProgress: 2, autoShip: false } };
    }
  }
}

function uptime() {
  return Date.now() - startTime;
}

// Phase 1: Observe the current state
async function observe() {
  const config = loadConfig();
  const context = {
    config,
    inboxMessages: [],
    signalMessages: [],
    apps: [],
    ideas: [],
    memory: {}
  };

  // Check ntfy for messages from owner
  try {
    context.signalMessages = await receiveMessages();
  } catch { /* ntfy not configured or unavailable */ }

  // Check chat inbox for user messages (dashboard)
  const inboxPath = join(DATA_DIR, 'chat', 'inbox.json');
  if (existsSync(inboxPath)) {
    try {
      const raw = readFileSync(inboxPath, 'utf-8');
      const parsed = JSON.parse(raw);
      context.inboxMessages = Array.isArray(parsed) ? parsed : (parsed.messages || []);
    } catch {
      context.inboxMessages = [];
    }
  }

  // List apps and read their status
  const appsDir = join(DATA_DIR, 'apps');
  if (existsSync(appsDir)) {
    try {
      const appDirs = readdirSync(appsDir, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name);

      for (const appName of appDirs) {
        const appInfo = { name: appName, status: 'unknown', notes: null, hasErrors: false };
        const notesPath = join(appsDir, appName, 'NOTES.md');
        if (existsSync(notesPath)) {
          try {
            const notes = readFileSync(notesPath, 'utf-8');
            appInfo.notes = notes;
            appInfo.status = parseAppStatus(notes);
            // Check for actual errors — ignore "0 errors", "no errors", "fixed", "bug fixed"
            const lower = notes.toLowerCase();
            const hasErrorWord = /\berror(?!s?\s*(pass|0|:?\s*0|:?\s*none))/i.test(notes);
            const hasFailedWord = /\bfailed\b/i.test(notes) && !/\bfixed\b/i.test(notes);
            appInfo.hasErrors = (hasErrorWord || hasFailedWord) && !lower.includes('bug fixed') && !lower.includes('0 errors');
          } catch { /* skip */ }
        } else {
          // No NOTES.md but has app files → agent started building but didn't finish
          const hasAppJson = existsSync(join(appsDir, appName, 'app.json'));
          const hasEnv = existsSync(join(appsDir, appName, '.env'));
          if (hasAppJson && !hasEnv) {
            appInfo.status = 'building'; // created from template but Supabase not set up
          } else if (hasAppJson) {
            appInfo.status = 'building'; // has screens but no notes = incomplete
          }
        }
        context.apps.push(appInfo);
      }
    } catch { /* skip */ }
  }

  // Check ideas directory
  const ideasDir = join(DATA_DIR, 'ideas');
  if (existsSync(ideasDir)) {
    try {
      const ideaFiles = readdirSync(ideasDir).filter(f => f.endsWith('.json') || f.endsWith('.md'));
      for (const file of ideaFiles) {
        try {
          const raw = readFileSync(join(ideasDir, file), 'utf-8');
          if (file.endsWith('.json')) {
            context.ideas.push({ file, ...JSON.parse(raw) });
          } else {
            context.ideas.push({ file, content: raw });
          }
        } catch { /* skip */ }
      }
    } catch { /* skip */ }
  }

  // Load memory
  context.memory = getAllMemory();

  return context;
}

function parseAppStatus(notes) {
  const lower = notes.toLowerCase();
  if (lower.includes('shipped') || lower.includes('published') || lower.includes('live')) return 'shipped';
  if (lower.includes('building') || lower.includes('in progress') || lower.includes('in-progress')) return 'building';
  if (lower.includes('ready to ship') || lower.includes('ready for submission')) return 'ready_to_ship';
  if (lower.includes('failed') || lower.includes('blocked')) return 'blocked';
  return 'unknown';
}

// Phase 2: Decide what to do
function prioritize(context) {
  const { config, inboxMessages, signalMessages, apps, ideas } = context;

  // a. Signal message from owner — absolute highest priority
  if (signalMessages.length > 0) {
    return {
      action: 'respond_to_signal',
      taskType: 'chat_response',
      details: { messages: signalMessages }
    };
  }

  // b. Dashboard chat message
  if (inboxMessages.length > 0) {
    return {
      action: 'respond_to_user',
      taskType: 'chat_response',
      details: { messages: inboxMessages }
    };
  }

  // b. Critical bug — app with errors
  const errorApps = apps.filter(a => a.hasErrors);
  if (errorApps.length > 0) {
    return {
      action: 'fix_bug',
      taskType: 'fix_bug',
      details: { app: errorApps[0].name, notes: errorApps[0].notes }
    };
  }

  // c. App ready to ship
  if (config.orchestrator?.autoShip) {
    const readyApps = apps.filter(a => a.status === 'ready_to_ship');
    if (readyApps.length > 0) {
      return {
        action: 'ship_app',
        taskType: 'aso_listing',
        details: { app: readyApps[0].name }
      };
    }
  }

  // d. Apps currently building — continue work
  const buildingApps = apps.filter(a => a.status === 'building');
  if (buildingApps.length > 0) {
    return {
      action: 'continue_build',
      taskType: 'build_screen',
      details: { app: buildingApps[0].name, notes: buildingApps[0].notes }
    };
  }

  // e. Capacity for new apps
  const inProgressCount = apps.filter(a => a.status === 'building' || a.status === 'ready_to_ship').length;
  const maxInProgress = config.orchestrator?.maxAppsInProgress || 2;

  if (inProgressCount < maxInProgress && ideas.length > 0) {
    // Pick highest-scored idea
    const scoredIdeas = ideas
      .filter(i => i.score !== undefined)
      .sort((a, b) => (b.score || 0) - (a.score || 0));

    const bestIdea = scoredIdeas[0] || ideas[0];
    return {
      action: 'start_new_app',
      taskType: 'architecture',
      details: { idea: bestIdea }
    };
  }

  // f. Nothing to build — scan for new niches
  if (ideas.length === 0) {
    return {
      action: 'scan_niches',
      taskType: 'niche_scan',
      details: {}
    };
  }

  // Nothing to do
  return null;
}

// Phase 3: Execute the action
async function act(action, context) {
  switch (action.action) {
    case 'respond_to_signal':
      return await handleNtfyChat(action.details.messages, context);

    case 'respond_to_user':
      return await handleUserChat(action.details.messages, context);

    case 'fix_bug':
      return await runAgent(
        `You are working on the app "${action.details.app}". Here are the current notes:\n\n${action.details.notes}\n\nFind and fix any errors or failures. Update NOTES.md when done.`,
        {
          taskType: action.taskType,
          workingDir: join(DATA_DIR, 'apps', action.details.app)
        }
      );

    case 'ship_app':
      return await runAgent(
        `The app "${action.details.app}" is ready to ship. Prepare the ASO listing (title, description, keywords, screenshots metadata). Then run "npx eas build" and "npx eas submit" if credentials are configured. Update NOTES.md with the result.`,
        {
          taskType: action.taskType,
          workingDir: join(DATA_DIR, 'apps', action.details.app)
        }
      );

    case 'continue_build': {
      const appDir = join(DATA_DIR, 'apps', action.details.app);
      const hasEnv = existsSync(join(appDir, '.env'));
      const hasNotes = !!action.details.notes;

      let continuePrompt = `Continue building the app "${action.details.app}".`;

      if (hasNotes) {
        continuePrompt += `\n\nHere are the current notes:\n\n${action.details.notes}`;
      } else {
        continuePrompt += `\n\nThis app has no NOTES.md yet — it was started but not finished. Read the existing screens in app/ to understand what's been built so far.`;
      }

      if (!hasEnv) {
        continuePrompt += `\n\nCRITICAL: This app has NO .env file — Supabase is not set up. Run "node src/create-app.js ${action.details.app}" from the AppFactory root to create the Supabase project and .env. If create-app fails because the app dir already exists, manually create the Supabase project using the Management API (see CLAUDE.md).`;
      }

      continuePrompt += `\n\nPick up where you left off. Build any missing screens. Connect to Supabase. Run visual tests with "node src/test-app.js". Update NOTES.md with progress.`;
      continuePrompt += `\n\nIMPORTANT: Follow the Emotional Design Rules in CLAUDE.md. Use FadeIn, StaggerItem, ScalePress, CountUp, Skeleton, EmptyState components. Every screen must feel alive.`;

      return await runAgent(continuePrompt, {
        taskType: action.taskType,
        workingDir: DATA_DIR
      });
    }

    case 'start_new_app':
      return await runAgent(
        `Start a new app based on this idea:\n\n${JSON.stringify(action.details.idea, null, 2)}\n\nUse the template in ../template/ to scaffold. Create the app in the apps/ directory. Write an architecture plan, then start building screens. Create NOTES.md to track progress.\n\nIMPORTANT: Read CLAUDE.md and follow the Emotional Design Rules. Every screen must use FadeIn, StaggerItem, ScalePress, Skeleton, EmptyState. Read memory/patterns.json for design patterns that drive engagement. Apps must feel alive, not just functional.`,
        {
          taskType: action.taskType,
          workingDir: DATA_DIR
        }
      );

    case 'scan_niches':
      return await runAgent(
        'Run the niche scanner pipeline: node src/pipeline.js. Save any promising results to the ideas/ directory as JSON files.',
        {
          taskType: action.taskType,
          workingDir: DATA_DIR
        }
      );

    default:
      return { success: false, error: `Unknown action: ${action.action}` };
  }
}

async function handleUserChat(messages, context) {
  // Build a prompt from user messages
  const messageText = messages.map(m => {
    const sender = m.from || 'user';
    const text = m.text || m.content || m.message || JSON.stringify(m);
    return `${sender}: ${text}`;
  }).join('\n');

  const memorySnapshot = JSON.stringify(context.memory?.meta || {});
  const appList = context.apps.map(a => `${a.name} (${a.status})`).join(', ') || 'none';
  const ideaCount = context.ideas.length;

  const result = await runAgent(
    `You are the AppFactory autonomous agent. The owner sent you a message:\n\n${messageText}\n\nCurrent apps: ${appList}\nIdeas in pipeline: ${ideaCount}\nMemory: ${memorySnapshot}\n\nIMPORTANT: If the owner is giving you a directive (e.g. "build an app", "scan niches", "research X"), EXECUTE IT using the tools available. You have access to:\n- node src/pipeline.js (scan niches)\n- node src/create-app.js AppName (create an app)\n- All file read/write tools to build screens\n- node src/test-app.js (visual testing)\n\nRead CLAUDE.md first for the full system guide. Work in the AppFactory project directory.\n\nIf it's just a question, answer concisely. If it's a goal, DO THE WORK and report what you did.`,
    {
      taskType: 'chat_response',
      workingDir: DATA_DIR
    }
  );

  // Write response to outbox
  const outboxPath = join(DATA_DIR, 'chat', 'outbox.json');
  const response = {
    messages: [{
      from: 'orchestrator',
      text: result.success ? (result.output?.raw || result.output?.result || JSON.stringify(result.output)) : `Error: ${result.error}`,
      timestamp: new Date().toISOString()
    }]
  };

  try {
    writeFileSync(outboxPath, JSON.stringify(response, null, 2));
  } catch (err) {
    console.error('Failed to write outbox:', err.message);
  }

  // Clear inbox
  const inboxPath = join(DATA_DIR, 'chat', 'inbox.json');
  try {
    writeFileSync(inboxPath, JSON.stringify([], null, 2));
  } catch { /* skip */ }

  return result;
}

async function handleNtfyChat(messages, context) {
  const messageText = messages.map(m => m.text).join('\n');
  const appList = context.apps.map(a => `${a.name} (${a.status})`).join(', ') || 'none';

  const result = await runAgent(
    `The owner messaged you via ntfy:\n\n${messageText}\n\nCurrent apps: ${appList}\n\nRespond concisely. This is a phone notification — keep it short.`,
    { taskType: 'chat_response' }
  );

  const reply = result.success
    ? (result.output?.raw || result.output?.result || JSON.stringify(result.output))
    : `Error processing your message: ${result.error}`;

  await sendNotification(reply, { title: 'AppFactory' });
  return result;
}

// Phase 4: Learn from the result + notify on critical events
function learn(action, result) {
  logActivity({
    action: action.action,
    app: action.details?.app || action.details?.idea?.file || null,
    model: result.model || 'unknown',
    result: result.success ? 'success' : 'error',
    error: result.error || null,
    duration: result.duration || null,
    cost: result.cost || null
  });

  // Update meta memory
  const meta = readMemory('meta');
  meta.totalCycles = (meta.totalCycles || 0) + 1;
  meta.lastAction = action.action;
  meta.lastActionAt = new Date().toISOString();
  meta.lastResult = result.success ? 'success' : 'error';
  writeMemory('meta', meta);

  // Track failures for learning
  if (!result.success) {
    const failures = readMemory('failures');
    if (!Array.isArray(failures.errors)) failures.errors = [];
    failures.errors.push({
      action: action.action,
      app: action.details?.app || null,
      error: result.error || 'unknown',
      timestamp: new Date().toISOString()
    });
    // Keep only last 50 failures
    if (failures.errors.length > 50) {
      failures.errors = failures.errors.slice(-50);
    }
    writeMemory('failures', failures);

    // Notify owner on Signal for repeated failures (3+ in a row)
    if (failures.errors.length >= 3) {
      const recent = failures.errors.slice(-3);
      const allRecent = recent.every(e =>
        Date.now() - new Date(e.timestamp).getTime() < 30 * 60 * 1000
      );
      if (allRecent) {
        NOTIFY.crashLoop(result.error || 'Multiple failures in the last 30 minutes');
      }
    }
  }

  // Notify on successful ship
  if (action.action === 'ship_app' && result.success) {
    NOTIFY.appShipped(action.details.app, 'store');
  }
}

// Main cycle
async function runCycle() {
  cycleCount++;
  writeStatus({ state: 'observing', cycleCount, uptime: uptime() });

  const context = await observe();

  writeStatus({ state: 'prioritizing', cycleCount, uptime: uptime() });
  const action = prioritize(context);

  if (!action) {
    writeStatus({ state: 'idle', cycleCount, uptime: uptime(), currentTask: 'Nothing to do' });
    console.log(`Cycle ${cycleCount}: Nothing to do.`);
    return;
  }

  console.log(`Cycle ${cycleCount}: ${action.action}${action.details?.app ? ` (${action.details.app})` : ''}`);
  writeStatus({ state: 'acting', currentTask: action.action, cycleCount, uptime: uptime() });

  const config = loadConfig();
  if (config.orchestrator?.dryRun) {
    console.log(`  [DRY RUN] Would execute: ${action.action}`);
    logActivity({ action: action.action, app: action.details?.app, model: 'dry-run', result: 'skipped (dry run)' });
    return;
  }

  const result = await act(action, context);
  learn(action, result);

  const status = result.success ? 'success' : 'error';
  console.log(`  Result: ${status} (${result.duration || 0}ms)`);

  writeStatus({ state: 'idle', cycleCount, uptime: uptime(), lastCycleAt: new Date().toISOString() });
}

// Entry point
async function main() {
  console.log('AppFactory Orchestrator starting...');

  // Ensure required directories exist
  for (const dir of ['logs', 'memory', 'chat', 'apps', 'ideas']) {
    const dirPath = join(DATA_DIR, dir);
    if (!existsSync(dirPath)) mkdirSync(dirPath, { recursive: true });
  }

  // Copy default config if none exists
  const configPath = join(DATA_DIR, 'config.json');
  if (!existsSync(configPath)) {
    const defaultConfigPath = join(DATA_DIR, 'config', 'default.json');
    if (existsSync(defaultConfigPath)) {
      const defaultConfig = readFileSync(defaultConfigPath, 'utf-8');
      writeFileSync(configPath, defaultConfig);
      console.log('Created config.json from defaults. Please configure your proxy URL and API keys.');
    } else {
      console.error('No config/default.json found. Cannot initialize.');
      process.exit(1);
    }
  }

  // Support --dry-run flag for single-cycle test
  if (process.argv.includes('--dry-run')) {
    console.log('Running single dry-run cycle...');
    const config = loadConfig();
    const originalDryRun = config.orchestrator?.dryRun;
    config.orchestrator = config.orchestrator || {};
    config.orchestrator.dryRun = true;
    writeFileSync(configPath, JSON.stringify(config, null, 2));

    try {
      await runCycle();
    } finally {
      // Restore original dryRun setting
      config.orchestrator.dryRun = originalDryRun || false;
      writeFileSync(configPath, JSON.stringify(config, null, 2));
    }

    console.log('Dry run complete.');
    return;
  }

  // Forever loop
  writeStatus({ state: 'starting', cycleCount: 0, uptime: 0 });
  console.log('Entering main loop...');

  while (true) {
    try {
      await runCycle();
    } catch (err) {
      console.error('Cycle error:', err.message);
      writeStatus({ state: 'error', error: err.message, cycleCount, uptime: uptime() });
      logActivity({ action: 'cycle_error', result: 'error', error: err.message });
    }

    const config = loadConfig();
    const interval = (config.orchestrator?.cycleIntervalMinutes || 5) * 60 * 1000;
    await new Promise(r => setTimeout(r, interval));
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  writeStatus({ state: 'crashed', error: err.message, cycleCount, uptime: uptime() });
  process.exit(1);
});
