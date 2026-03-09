// Setup Supabase for an existing app
// Usage: node src/setup-supabase.js <app-name>

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..');
const APPS_DIR = join(ROOT, 'apps');

// Load env
const envPath = join(ROOT, '.env');
const env = {};
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) env[key.trim()] = rest.join('=').trim();
  }
}

const SUPABASE_TOKEN = env.SUPABASE_ACCESS_TOKEN;
const ORG_ID = env.SUPABASE_ORG_ID || 'skelbzdqhkawuctdjsbb'; // Nodenester's Org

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
      region: 'us-east-1',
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
  console.log(`[SUPABASE] Getting project keys...`);
  const res = await supabaseApi(`/projects/${projectId}/api-keys`);
  if (!res.ok) {
    console.error(`[SUPABASE] Failed to get keys:`, res.data);
    return null;
  }

  const keys = res.data;
  const anonKey = keys.find(k => k.name === 'anon/public');
  const serviceKey = keys.find(k => k.name === 'service_role');

  return { anonKey, serviceKey };
}

async function runSql(projectId, query) {
  const res = await supabaseApi(`/projects/${projectId}/database/query`, {
    method: 'POST',
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    console.error('[SQL] Error:', res.data);
    return null;
  }

  return res.data;
}

async function main() {
  const appName = process.argv[2];
  if (!appName) {
    console.error('Usage: node src/setup-supabase.js <app-name>');
    process.exit(1);
  }

  console.log(`\n=== Setting up Supabase for ${appName} ===\n`);

  // Create Supabase project
  const project = await createSupabaseProject(appName);
  if (!project) {
    process.exit(1);
  }

  // Wait for project to be ready
  const ready = await waitForProject(project.id);
  if (!ready) {
    process.exit(1);
  }

  // Get project keys
  const keys = await getProjectKeys(project.id);
  if (!keys) {
    process.exit(1);
  }

  console.log(`[SUPABASE] Project URL: https://${project.id}.supabase.co`);
  console.log(`[SUPABASE] Anon Key: ${keys.anonKey.api_key.slice(0, 20)}...`);

  // Write .env file for the app
  const appEnvPath = join(APPS_DIR, appName, '.env');
  const envContent = `# Supabase
EXPO_PUBLIC_SUPABASE_URL=https://${project.id}.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=${keys.anonKey.api_key}
`;

  writeFileSync(appEnvPath, envContent);
  console.log(`\n[ENV] Created ${appEnvPath}`);

  // Run base schemas (analytics, feedback, push-tokens)
  console.log('\n[SQL] Running base schemas...');

  // Analytics schema
  await runSql(project.id, readFileSync(join(ROOT, 'schemas/analytics.sql'), 'utf8'));
  console.log('[SQL] ✓ Analytics schema');

  // Feedback schema
  await runSql(project.id, readFileSync(join(ROOT, 'schemas/feedback.sql'), 'utf8'));
  console.log('[SQL] ✓ Feedback schema');

  // Push tokens schema
  await runSql(project.id, readFileSync(join(ROOT, 'schemas/push-tokens.sql'), 'utf8'));
  console.log('[SQL] ✓ Push tokens schema');

  console.log('\n=== Setup complete! ===');
  console.log(`Project ID: ${project.id}`);
  console.log(`DB Password: ${project.dbPass}`);
}

main().catch(console.error);
