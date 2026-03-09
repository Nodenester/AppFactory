// List existing Supabase projects
import { readFileSync, existsSync } from 'fs';

const envPath = '.env';
const env = {};
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) env[key.trim()] = rest.join('=').trim();
  }
}

const SUPABASE_TOKEN = env.SUPABASE_ACCESS_TOKEN;
const ORG_ID = env.SUPABASE_ORG_ID || 'skelbzdqhkawuctdjsbb';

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

async function main() {
  console.log('Fetching projects for organization:', ORG_ID);
  const res = await supabaseApi(`/organizations/${ORG_ID}/projects`);
  console.log(JSON.stringify(res, null, 2));
}

main().catch(console.error);
