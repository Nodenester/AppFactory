// Send push notifications via Expo Push API
// Usage: node src/notify.js <AppName> --title "Title" --body "Message" [--user <user-id>]

import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const APPS_DIR = join(ROOT, 'apps');

// Load root .env for Supabase access token
const rootEnv = {};
const rootEnvPath = join(ROOT, '.env');
if (existsSync(rootEnvPath)) {
  for (const line of readFileSync(rootEnvPath, 'utf-8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) rootEnv[key.trim()] = rest.join('=').trim();
  }
}

const SUPABASE_TOKEN = rootEnv.SUPABASE_ACCESS_TOKEN;

function loadAppEnv(appName) {
  const envPath = join(APPS_DIR, appName, '.env');
  if (!existsSync(envPath)) return {};
  const env = {};
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length && !key.startsWith('#')) env[key.trim()] = rest.join('=').trim();
  }
  return env;
}

async function getTokens(projectId, userId) {
  let query = 'select token from push_tokens';
  if (userId) query += ` where user_id = '${userId}'`;

  const res = await fetch(`https://api.supabase.com/v1/projects/${projectId}/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data.map(r => r.token).filter(Boolean) : [];
}

async function sendPush(tokens, title, body, data = {}) {
  // Expo Push API: https://docs.expo.dev/push-notifications/sending-notifications/
  const messages = tokens
    .filter(token => token.startsWith('ExponentPushToken['))
    .map(token => ({
      to: token,
      sound: 'default',
      title,
      body,
      data,
    }));

  if (messages.length === 0) {
    console.log('[NOTIFY] No valid Expo push tokens found.');
    return [];
  }

  // Expo accepts up to 100 messages per request
  const results = [];
  for (let i = 0; i < messages.length; i += 100) {
    const batch = messages.slice(i, i + 100);
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batch),
    });

    if (res.ok) {
      const data = await res.json();
      results.push(...(data.data || []));
    } else {
      console.error(`[NOTIFY] Expo API error: ${res.status}`);
    }
  }

  return results;
}

async function main() {
  const args = process.argv.slice(2);
  const appName = args[0];

  if (!appName || appName.startsWith('--')) {
    console.log(`
NOTIFY — Send Push Notifications

Usage:
  node src/notify.js <AppName> --title "Title" --body "Message" [--user <user-id>]

Examples:
  node src/notify.js CleanHome --title "Time to clean!" --body "You have 3 overdue tasks"
  node src/notify.js CleanHome --title "Update" --body "New features!" --user abc-123

What it does:
  1. Reads push tokens from the app's Supabase project
  2. Sends notifications via Expo Push API (free, no account needed)
  3. Reports delivery status
`);
    process.exit(0);
  }

  if (!SUPABASE_TOKEN) {
    console.error('[NOTIFY] Missing SUPABASE_ACCESS_TOKEN in .env');
    process.exit(1);
  }

  const titleIdx = args.indexOf('--title');
  const bodyIdx = args.indexOf('--body');
  const userIdx = args.indexOf('--user');

  const title = titleIdx !== -1 ? args[titleIdx + 1] : 'Notification';
  const body = bodyIdx !== -1 ? args[bodyIdx + 1] : '';
  const userId = userIdx !== -1 ? args[userIdx + 1] : null;

  const appEnv = loadAppEnv(appName);
  const projectId = appEnv.SUPABASE_PROJECT_ID;

  if (!projectId) {
    console.error(`[NOTIFY] No SUPABASE_PROJECT_ID found for ${appName}`);
    process.exit(1);
  }

  console.log(`[NOTIFY] App: ${appName} (${projectId})`);
  console.log(`[NOTIFY] Title: ${title}`);
  console.log(`[NOTIFY] Body: ${body}`);
  if (userId) console.log(`[NOTIFY] Target user: ${userId}`);

  // Get tokens
  console.log('[NOTIFY] Fetching push tokens...');
  const tokens = await getTokens(projectId, userId);
  console.log(`[NOTIFY] Found ${tokens.length} token(s)`);

  if (tokens.length === 0) {
    console.log('[NOTIFY] No tokens — no notifications to send.');
    return;
  }

  // Send
  console.log('[NOTIFY] Sending...');
  const results = await sendPush(tokens, title, body);
  console.log(`[NOTIFY] Sent ${results.length} notification(s)`);

  const ok = results.filter(r => r.status === 'ok').length;
  const errors = results.filter(r => r.status === 'error');
  console.log(`[NOTIFY] Success: ${ok}, Errors: ${errors.length}`);

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`  - ${err.message} (${err.details?.error || 'unknown'})`);
    }
  }
}

main().catch(err => {
  console.error('Notify failed:', err);
  process.exit(1);
});
