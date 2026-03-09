// List available Supabase organizations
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
  console.log('Fetching organizations...');
  const res = await supabaseApi('/organizations');
  console.log(JSON.stringify(res, null, 2));
}

main().catch(console.error);
