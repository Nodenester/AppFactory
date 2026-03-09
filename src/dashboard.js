// Dashboard: cross-app report for agents
// Queries ALL apps: analytics, feedback, revenue (RevenueCat), reviews
// Usage: node src/dashboard.js [--app AppName]

import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const APPS_DIR = join(ROOT, 'apps');

// Load root .env
const rootEnv = {};
const rootEnvPath = join(ROOT, '.env');
if (existsSync(rootEnvPath)) {
  for (const line of readFileSync(rootEnvPath, 'utf-8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) rootEnv[key.trim()] = rest.join('=').trim();
  }
}

const SUPABASE_TOKEN = rootEnv.SUPABASE_ACCESS_TOKEN;
const REVENUECAT_KEY = rootEnv.REVENUECAT_API_KEY;

function loadAppEnv(appDir) {
  const envPath = join(appDir, '.env');
  if (!existsSync(envPath)) return {};
  const env = {};
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && rest.length && !key.startsWith('#')) env[key.trim()] = rest.join('=').trim();
  }
  return env;
}

function discoverApps() {
  if (!existsSync(APPS_DIR)) return [];
  return readdirSync(APPS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => ({
      name: d.name,
      dir: join(APPS_DIR, d.name),
      env: loadAppEnv(join(APPS_DIR, d.name)),
    }))
    .filter(app => app.env.SUPABASE_PROJECT_ID);
}

async function supabaseQuery(projectId, query) {
  if (!SUPABASE_TOKEN) return null;
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectId}/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) return null;
  return res.json();
}

async function getAnalytics(projectId) {
  // DAU for last 7 days
  const dau = await supabaseQuery(projectId, `
    select date, unique_users from analytics_daily
    where event = 'session_start' and date >= current_date - 7
    order by date desc
  `);

  // Total events today
  const todayEvents = await supabaseQuery(projectId, `
    select count(*) as count from analytics_events
    where created_at >= current_date
  `);

  // Top screens (last 7 days)
  const topScreens = await supabaseQuery(projectId, `
    select data->>'screen' as screen, count(*) as views
    from analytics_events
    where event = 'screen_view' and created_at >= current_date - 7
    group by data->>'screen'
    order by views desc
    limit 5
  `);

  // Retention: users who came back today who also used app 7 days ago
  const retention = await supabaseQuery(projectId, `
    select count(distinct a.user_id) as retained
    from analytics_events a
    where a.created_at >= current_date
      and a.user_id in (
        select distinct user_id from analytics_events
        where created_at >= current_date - 8 and created_at < current_date - 6
      )
  `);

  return { dau, todayEvents, topScreens, retention };
}

async function getFeedback(projectId) {
  // Top feedback by votes
  const top = await supabaseQuery(projectId, `
    select title, vote_count, category, status
    from feedback
    order by vote_count desc
    limit 10
  `);

  // Feedback counts by status
  const counts = await supabaseQuery(projectId, `
    select status, count(*) as count
    from feedback
    group by status
  `);

  return { top, counts };
}

async function getRevenueCatRevenue() {
  if (!REVENUECAT_KEY) return null;

  try {
    const res = await fetch('https://api.revenuecat.com/v2/projects', {
      headers: { 'Authorization': `Bearer ${REVENUECAT_KEY}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.items || [];
  } catch {
    return null;
  }
}

function formatReport(apps, results) {
  const lines = [];
  const now = new Date().toISOString().split('T')[0];

  lines.push(`# AppFactory Dashboard — ${now}`);
  lines.push('');
  lines.push(`**Apps tracked:** ${apps.length}`);
  lines.push('');

  for (const app of apps) {
    const r = results[app.name];
    lines.push(`---`);
    lines.push(`## ${app.name}`);
    lines.push(`- **Supabase:** ${app.env.SUPABASE_PROJECT_ID}`);
    lines.push('');

    // Analytics
    if (r?.analytics?.dau && Array.isArray(r.analytics.dau)) {
      lines.push('### Analytics (7 days)');
      lines.push('| Date | DAU |');
      lines.push('|------|-----|');
      for (const row of r.analytics.dau) {
        lines.push(`| ${row.date} | ${row.unique_users} |`);
      }
      lines.push('');
    }

    if (r?.analytics?.topScreens && Array.isArray(r.analytics.topScreens)) {
      lines.push('**Top screens:**');
      for (const row of r.analytics.topScreens) {
        lines.push(`- ${row.screen}: ${row.views} views`);
      }
      lines.push('');
    }

    if (r?.analytics?.retention && Array.isArray(r.analytics.retention) && r.analytics.retention[0]) {
      lines.push(`**7-day retention:** ${r.analytics.retention[0].retained} users returned`);
      lines.push('');
    }

    // Feedback
    if (r?.feedback?.top && Array.isArray(r.feedback.top) && r.feedback.top.length > 0) {
      lines.push('### Feedback');
      if (r.feedback.counts && Array.isArray(r.feedback.counts)) {
        const statusLine = r.feedback.counts.map(c => `${c.status}: ${c.count}`).join(', ');
        lines.push(`Status: ${statusLine}`);
        lines.push('');
      }
      lines.push('| Votes | Title | Category | Status |');
      lines.push('|-------|-------|----------|--------|');
      for (const row of r.feedback.top) {
        lines.push(`| ${row.vote_count} | ${row.title} | ${row.category} | ${row.status} |`);
      }
      lines.push('');
    }

    // Notes
    const notesPath = join(app.dir, 'NOTES.md');
    if (existsSync(notesPath)) {
      const notes = readFileSync(notesPath, 'utf-8');
      const statusMatch = notes.match(/## Status\n([\s\S]*?)(?=\n##|$)/);
      if (statusMatch) {
        lines.push('### Status (from NOTES.md)');
        lines.push(statusMatch[1].trim());
        lines.push('');
      }
    }
  }

  // RevenueCat
  if (results._revenuecat) {
    lines.push('---');
    lines.push('## RevenueCat');
    for (const proj of results._revenuecat) {
      lines.push(`- **${proj.name}** (${proj.id})`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('*Generated by AppFactory dashboard*');

  return lines.join('\n');
}

async function main() {
  const filterApp = process.argv.includes('--app') ?
    process.argv[process.argv.indexOf('--app') + 1] : null;

  console.log('[DASHBOARD] Discovering apps...');
  let apps = discoverApps();

  if (filterApp) {
    apps = apps.filter(a => a.name === filterApp);
    if (apps.length === 0) {
      console.error(`[DASHBOARD] App "${filterApp}" not found.`);
      process.exit(1);
    }
  }

  console.log(`[DASHBOARD] Found ${apps.length} app(s): ${apps.map(a => a.name).join(', ')}`);

  if (!SUPABASE_TOKEN) {
    console.error('[DASHBOARD] No SUPABASE_ACCESS_TOKEN — cannot query databases.');
    process.exit(1);
  }

  const results = {};

  // Query each app in parallel
  await Promise.all(apps.map(async (app) => {
    const pid = app.env.SUPABASE_PROJECT_ID;
    console.log(`[DASHBOARD] Querying ${app.name} (${pid})...`);

    const [analytics, feedback] = await Promise.all([
      getAnalytics(pid).catch(() => null),
      getFeedback(pid).catch(() => null),
    ]);

    results[app.name] = { analytics, feedback };
  }));

  // RevenueCat
  const rcProjects = await getRevenueCatRevenue();
  if (rcProjects) results._revenuecat = rcProjects;

  // Generate report
  const report = formatReport(apps, results);
  console.log('');
  console.log(report);
}

main().catch(err => {
  console.error('Dashboard failed:', err);
  process.exit(1);
});
