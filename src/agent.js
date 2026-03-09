import { spawn, execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';
import { logActivity } from './heartbeat.js';

const DATA_DIR = process.env.DATA_DIR || process.cwd();

const DEFAULT_ALLOWED_TOOLS = 'Read,Edit,Write,Bash(npm *),Bash(node *),Bash(npx *),Bash(cd *),Glob,Grep';
const DEFAULT_TIMEOUT = 5 * 60 * 1000; // 5 minutes

// Timeouts per task type — big tasks need more time
const TASK_TIMEOUTS = {
  chat_response:  30 * 60 * 1000, // 30 min — user directives can be huge
  architecture:   30 * 60 * 1000, // 30 min — designing + building a new app
  build_screen:   20 * 60 * 1000, // 20 min — building screens iteratively
  fix_bug:        15 * 60 * 1000, // 15 min — debugging
  aso_listing:    10 * 60 * 1000, // 10 min — generating store listing
  debug_complex:  20 * 60 * 1000, // 20 min — deep debugging
  niche_scan:      5 * 60 * 1000, //  5 min — quick scan
  status_check:    2 * 60 * 1000, //  2 min — just reading state
};

function loadConfig() {
  const configPath = join(DATA_DIR, 'config.json');
  const defaultPath = join(DATA_DIR, 'config', 'default.json');
  try {
    return JSON.parse(readFileSync(configPath, 'utf-8'));
  } catch {
    try {
      return JSON.parse(readFileSync(defaultPath, 'utf-8'));
    } catch {
      console.error('No config found. Using built-in defaults.');
      return { models: {}, modelRouting: {}, proxy: {} };
    }
  }
}

// Kill a process and all its children (Windows-compatible)
function killProcessTree(pid) {
  try {
    // taskkill /T kills the entire process tree on Windows
    execSync(`taskkill /pid ${pid} /f /t`, { stdio: 'ignore', timeout: 10000 });
  } catch {
    // Fallback: try plain kill
    try {
      process.kill(pid, 'SIGKILL');
    } catch { /* already dead */ }
  }
}

export function selectModel(taskType) {
  const config = loadConfig();
  const tier = config.modelRouting?.[taskType] || 'standard';
  return config.models?.[tier] || config.models?.standard || 'claude-sonnet-4-6';
}

export async function runAgent(task, options = {}) {
  const {
    model: explicitModel,
    taskType,
    workingDir,
    allowedTools = DEFAULT_ALLOWED_TOOLS,
    systemPrompt,
    timeout: explicitTimeout,
  } = options;

  // Use explicit timeout → task-type timeout → default
  const timeout = explicitTimeout || TASK_TIMEOUTS[taskType] || DEFAULT_TIMEOUT;

  const config = loadConfig();
  const model = explicitModel || (taskType ? selectModel(taskType) : config.models?.standard || 'claude-sonnet-4-6');
  const startTime = Date.now();

  const defaultSystemPrompt = 'You are the AppFactory agent. Read CLAUDE.md first. Follow the Emotional Design Rules — every screen must feel alive. Use the animation components (FadeIn, StaggerItem, ScalePress, CountUp, Skeleton, EmptyState). Read memory/patterns.json for proven patterns.';
  const finalPrompt = systemPrompt ? `${defaultSystemPrompt} ${systemPrompt}` : defaultSystemPrompt;

  const args = [
    '-p', '-',  // read prompt from stdin
    '--model', model,
    '--output-format', 'json',
    '--allowedTools', allowedTools,
    '--append-system-prompt', finalPrompt
  ];

  // Build env for child process
  const childEnv = { ...process.env };
  delete childEnv.CLAUDECODE;
  if (config.proxy?.baseUrl) {
    childEnv.ANTHROPIC_BASE_URL = config.proxy.baseUrl;
  }
  if (config.proxy?.apiKey) {
    childEnv.ANTHROPIC_API_KEY = config.proxy.apiKey;
  }

  console.log(`Running agent [${taskType || 'task'}] with model ${model}...`);

  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let killed = false;

    const child = spawn('claude', args, {
      env: childEnv,
      cwd: workingDir || undefined,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    // Write prompt to stdin and close it
    child.stdin.write(task);
    child.stdin.end();

    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    // Timeout — kill the ENTIRE process tree, not just the direct child
    const timer = setTimeout(() => {
      killed = true;
      console.error(`Agent [${taskType}]: Timeout after ${timeout}ms — killing process tree (PID ${child.pid})`);
      killProcessTree(child.pid);
    }, timeout);

    child.on('close', (code) => {
      clearTimeout(timer);
      const duration = Date.now() - startTime;

      if (killed) {
        const agentResult = {
          success: false,
          output: null,
          error: `Timeout after ${timeout}ms`,
          model,
          duration,
          cost: null
        };
        console.error(`Agent error [${taskType}]: ${agentResult.error}`);
        logActivity({ action: taskType || 'agent_task', model, result: 'error', error: agentResult.error, duration });
        return resolve(agentResult);
      }

      if (code !== 0) {
        const errorMsg = (stderr.trim() || stdout.trim() || `Exit code ${code}`).slice(0, 2000);
        const agentResult = {
          success: false,
          output: null,
          error: errorMsg,
          model,
          duration,
          cost: null
        };
        console.error(`Agent error [${taskType}]: ${agentResult.error.slice(0, 300)}`);
        logActivity({ action: taskType || 'agent_task', model, result: 'error', error: agentResult.error.slice(0, 500), duration });
        return resolve(agentResult);
      }

      let output;
      try {
        output = JSON.parse(stdout);
      } catch {
        output = { raw: stdout.trim() };
      }

      const agentResult = {
        success: true,
        output,
        model,
        duration,
        cost: output?.cost_usd || null
      };

      console.log(`Agent completed [${taskType}] in ${(duration / 1000).toFixed(0)}s`);
      logActivity({ action: taskType || 'agent_task', model, result: 'success', duration, cost: agentResult.cost });
      resolve(agentResult);
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      const duration = Date.now() - startTime;
      const agentResult = {
        success: false,
        output: null,
        error: err.message?.slice(0, 2000) || 'Unknown error',
        model,
        duration,
        cost: null
      };
      console.error(`Agent error [${taskType}]: ${agentResult.error.slice(0, 300)}`);
      logActivity({ action: taskType || 'agent_task', model, result: 'error', error: agentResult.error.slice(0, 500), duration });
      resolve(agentResult);
    });
  });
}
