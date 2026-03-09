// Create a new app: copies template, creates Supabase project, wires everything up
// Usage: node src/create-app.js <app-name> [--schema <schema-file>]

import { cpSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const TEMPLATE_DIR = join(ROOT, 'template');
const APPS_DIR = join(ROOT, 'apps');

// Load env
const envPath = join(ROOT, '.env');
const env = {};
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) env[key.trim()] = rest.join('=').trim();
  }
}

const SUPABASE_TOKEN = env.SUPABASE_ACCESS_TOKEN;
const ORG_ID = env.SUPABASE_ORG_ID || 'skelbzdqhkawuctdjsbb'; // default to your org
const REVENUECAT_KEY = env.REVENUECAT_API_KEY;

if (!SUPABASE_TOKEN) {
  console.error('Missing SUPABASE_ACCESS_TOKEN in .env');
  process.exit(1);
}

async function supabaseApi(path, options = {}) {
  const res = await fetch(`https://api.supabase.com/v1${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${SUPABASE_TOKEN}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

function generatePassword() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
  let pw = '';
  for (let i = 0; i < 24; i++) pw += chars[Math.floor(Math.random() * chars.length)];
  return pw;
}

async function createSupabaseProject(appName) {
  console.log(`[SUPABASE] Creating project "${appName}"...`);

  const dbPass = generatePassword();
  const res = await supabaseApi('/projects', {
    method: 'POST',
    body: JSON.stringify({
      name: appName,
      organization_id: ORG_ID,
      plan: 'free',
      region: 'eu-central-1',
      db_pass: dbPass,
    }),
  });

  if (!res.ok) {
    console.error(`[SUPABASE] Failed to create project:`, res.data);
    return null;
  }

  const project = res.data;
  console.log(`[SUPABASE] Project created: ${project.id}`);
  console.log(`[SUPABASE] Region: ${project.region}`);

  return { ...project, dbPass };
}

async function waitForProject(projectId) {
  console.log(`[SUPABASE] Waiting for project to be ready...`);
  for (let i = 0; i < 30; i++) {
    const res = await supabaseApi(`/projects/${projectId}`);
    if (res.ok && res.data.status === 'ACTIVE_HEALTHY') {
      console.log(`[SUPABASE] Project is ready!`);
      return true;
    }
    process.stdout.write('.');
    await new Promise(r => setTimeout(r, 5000));
  }
  console.log('\n[SUPABASE] Timeout waiting for project');
  return false;
}

async function getProjectKeys(projectId) {
  const res = await supabaseApi(`/projects/${projectId}/api-keys`);
  if (!res.ok) return null;

  const keys = res.data;
  const anon = keys.find(k => k.name === 'anon');
  const service = keys.find(k => k.name === 'service_role');

  return {
    anonKey: anon?.api_key,
    serviceKey: service?.api_key,
    url: `https://${projectId}.supabase.co`,
  };
}

async function runSQL(projectId, query) {
  const res = await supabaseApi(`/projects/${projectId}/database/query`, {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
  return res;
}

// ── RevenueCat API ──

async function revenuecatApi(path, options = {}) {
  const res = await fetch(`https://api.revenuecat.com/v2${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${REVENUECAT_KEY}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, data: JSON.parse(text) };
  } catch {
    return { ok: res.ok, status: res.status, data: text };
  }
}

async function setupRevenueCat(appName) {
  if (!REVENUECAT_KEY) {
    console.log('[REVENUECAT] No API key configured — skipping.');
    return null;
  }

  console.log(`[REVENUECAT] Checking existing projects...`);

  // List existing projects
  const listRes = await revenuecatApi('/projects');
  if (!listRes.ok) {
    console.warn('[REVENUECAT] Could not list projects:', listRes.data);
    return null;
  }

  const projects = listRes.data.items || [];
  console.log(`[REVENUECAT] Found ${projects.length} project(s)`);

  // Try to create a new project (requires developer-level token atk_)
  let project = null;
  const createRes = await revenuecatApi('/projects', {
    method: 'POST',
    body: JSON.stringify({ name: appName }),
  });

  if (createRes.ok) {
    project = createRes.data;
    console.log(`[REVENUECAT] Created project: ${project.id}`);
  } else {
    // sk_ keys are project-scoped — use existing project
    project = projects[0];
    if (project) {
      console.log(`[REVENUECAT] Using existing project: ${project.name} (${project.id})`);
      console.log(`[REVENUECAT] Note: sk_ keys can't create new projects. Use OAuth (atk_) for multi-project.`);
    } else {
      console.warn('[REVENUECAT] No projects found and cannot create one.');
      return null;
    }
  }

  // App creation requires store credentials (bundle_id / package_name)
  // which we don't have until EAS Build is configured.
  // For now, just return the project info — apps are created at ship time.
  console.log(`[REVENUECAT] Apps will be created at ship time (requires bundle_id / package_name).`);

  return { project, apps: {}, keys: {} };
}

async function createApp(appName, options = {}) {
  const appDir = join(APPS_DIR, appName);

  // 1. Check if app already exists
  if (existsSync(appDir)) {
    console.error(`[ERROR] App "${appName}" already exists at ${appDir}`);
    process.exit(1);
  }

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log(`║  Creating: ${appName.padEnd(37)} ║`);
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');

  // 2. Copy template
  console.log(`[APP] Copying template to apps/${appName}/...`);
  mkdirSync(APPS_DIR, { recursive: true });
  cpSync(TEMPLATE_DIR, appDir, {
    recursive: true,
    filter: (src) => !src.includes('node_modules') && !src.includes('.expo'),
  });
  console.log(`[APP] Template copied.`);

  // 3. Update app.json
  const appJsonPath = join(appDir, 'app.json');
  const appJson = JSON.parse(readFileSync(appJsonPath, 'utf-8'));
  const slug = appName.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  appJson.expo.name = appName;
  appJson.expo.slug = slug;
  appJson.expo.scheme = slug;
  writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2));
  console.log(`[APP] Updated app.json (name: "${appName}", slug: "${slug}")`);

  // 4. Create Supabase project
  const project = await createSupabaseProject(appName);
  if (!project) {
    console.error('[ERROR] Failed to create Supabase project. App files are in place but not wired.');
    return { appDir, project: null };
  }

  // 5. Wait for project to be ready
  const ready = await waitForProject(project.id);
  if (!ready) {
    console.warn('[WARN] Project not ready yet. You may need to wait and re-run setup.');
  }

  // 6. Get API keys
  const keys = await getProjectKeys(project.id);
  if (!keys) {
    console.error('[ERROR] Could not retrieve API keys.');
    return { appDir, project };
  }

  // 7. Set up RevenueCat
  const rc = await setupRevenueCat(appName);

  // 8. Write .env
  const rcIosKey = rc?.keys?.app_store || '';
  const rcAndroidKey = rc?.keys?.play_store || '';
  const envContent = [
    `# Supabase — auto-generated by create-app.js`,
    `EXPO_PUBLIC_SUPABASE_URL=${keys.url}`,
    `EXPO_PUBLIC_SUPABASE_ANON_KEY=${keys.anonKey}`,
    ``,
    `# Internal (not exposed to app)`,
    `SUPABASE_PROJECT_ID=${project.id}`,
    `SUPABASE_SERVICE_KEY=${keys.serviceKey}`,
    `SUPABASE_DB_PASS=${project.dbPass}`,
    ``,
    `# RevenueCat`,
    rcIosKey     ? `EXPO_PUBLIC_REVENUECAT_IOS_KEY=${rcIosKey}` : `# EXPO_PUBLIC_REVENUECAT_IOS_KEY=`,
    rcAndroidKey ? `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=${rcAndroidKey}` : `# EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=`,
    rc?.project  ? `REVENUECAT_PROJECT_ID=${rc.project.id}` : `# REVENUECAT_PROJECT_ID=`,
  ].join('\n');

  writeFileSync(join(appDir, '.env'), envContent);
  console.log(`[APP] Wrote .env with Supabase credentials`);

  // 9. Run template schemas (analytics, feedback, push-tokens)
  const templateSchemas = ['schemas/analytics.sql', 'schemas/feedback.sql', 'schemas/push-tokens.sql'];
  for (const schemaRel of templateSchemas) {
    const schemaPath = join(ROOT, schemaRel);
    if (existsSync(schemaPath)) {
      const sql = readFileSync(schemaPath, 'utf-8');
      console.log(`[SUPABASE] Running template schema: ${schemaRel}...`);
      const result = await runSQL(project.id, sql);
      if (result.ok) {
        console.log(`[SUPABASE] ${schemaRel} applied.`);
      } else {
        console.warn(`[SUPABASE] ${schemaRel} warning:`, result.data);
      }
    }
  }

  // 10. Run app-specific schema SQL if provided
  if (options.schemaFile) {
    const schemaPath = join(ROOT, options.schemaFile);
    if (existsSync(schemaPath)) {
      const sql = readFileSync(schemaPath, 'utf-8');
      console.log(`[SUPABASE] Running app schema from ${options.schemaFile}...`);
      const result = await runSQL(project.id, sql);
      if (result.ok) {
        console.log(`[SUPABASE] App schema applied successfully.`);
      } else {
        console.error(`[SUPABASE] App schema error:`, result.data);
      }
    }
  }

  // 11. Install dependencies
  console.log(`[APP] Installing dependencies...`);
  try {
    execSync('npm install', { cwd: appDir, stdio: 'pipe' });
    console.log(`[APP] Dependencies installed.`);
  } catch (err) {
    console.warn(`[WARN] npm install had issues — run manually in apps/${appName}/`);
  }

  // Done
  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║                    READY                         ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log(`  App directory:   apps/${appName}/`);
  console.log(`  Supabase URL:    ${keys.url}`);
  console.log(`  Supabase ID:     ${project.id}`);
  if (rc?.project) {
    console.log(`  RevenueCat:      ${rc.project.id}`);
  }
  console.log(`  .env:            apps/${appName}/.env`);
  console.log('');
  console.log('  Next steps:');
  console.log(`    1. cd apps/${appName}`);
  console.log('    2. Edit app/(tabs)/index.tsx — build your screens');
  console.log('    3. npm run web — test in browser');
  console.log('    4. node ../../src/test-app.js — visual test');
  console.log('');

  return { appDir, project, keys };
}

// CLI
const appName = process.argv[2];
const schemaIdx = process.argv.indexOf('--schema');
const schemaFile = schemaIdx !== -1 ? process.argv[schemaIdx + 1] : null;

if (!appName) {
  console.log(`
APP FACTORY — Create New App

Usage:
  node src/create-app.js <app-name> [--schema <sql-file>]

Examples:
  node src/create-app.js CleanHome
  node src/create-app.js MoodTracker --schema schemas/mood-tracker.sql

What it does:
  1. Copies template/ to apps/<app-name>/
  2. Updates app.json with the name
  3. Creates a Supabase project (via API)
  4. Waits for it to be ready
  5. Gets API keys, writes .env
  6. Optionally runs a SQL schema file
  7. Installs npm dependencies
`);
  process.exit(0);
}

createApp(appName, { schemaFile }).catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});

export { createApp, supabaseApi, runSQL, getProjectKeys };
