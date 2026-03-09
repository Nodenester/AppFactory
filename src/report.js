// Report formatter: reads pipeline JSON output and produces
// machine-readable summaries optimized for AI agent consumption

import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, '..', 'output');

function loadLatestReport() {
  const files = readdirSync(OUTPUT_DIR)
    .filter(f => f.startsWith('scan-') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.error('No scan reports found in output/. Run the pipeline first.');
    process.exit(1);
  }

  const filepath = join(OUTPUT_DIR, files[0]);
  console.log(`Loading: ${files[0]}`);
  return JSON.parse(readFileSync(filepath, 'utf-8'));
}

function formatForAI(report) {
  const { meta, opportunities } = report;

  const lines = [
    '# App Opportunity Scan Report',
    '',
    `Date: ${meta.timestamp}`,
    `Seeds: ${meta.seeds.join(', ')}`,
    `Country: ${meta.country}`,
    `Keywords discovered: ${meta.discoveredKeywords}`,
    `Keywords scored: ${meta.scoredKeywords}`,
    `Keywords deeply analyzed: ${meta.analyzedKeywords}`,
    `Scan duration: ${meta.elapsedSeconds}s`,
    '',
    '## Top Opportunities (sorted by score)',
    '',
  ];

  for (let i = 0; i < opportunities.length; i++) {
    const o = opportunities[i];
    lines.push(`### ${i + 1}. "${o.keyword}" — Score: ${o.opportunityScore}`);
    lines.push(`- Difficulty: ${o.difficulty}/10, Traffic: ${o.traffic}/10`);
    lines.push(`- Google Play results: ${o.gplayResults}, App Store results: ${o.iosResults}`);
    lines.push(`- Monetization: ${o.monetization.free} free, ${o.monetization.paid} paid, ${o.monetization.iap} IAP`);

    if (o.weaknesses.length > 0) {
      lines.push('- Competitor weaknesses:');
      for (const w of o.weaknesses) {
        lines.push(`  - [${w.severity}] ${w.detail}`);
      }
    }

    if (o.painPoints.length > 0) {
      lines.push('- User complaints (from negative reviews):');
      for (const p of o.painPoints.slice(0, 5)) {
        lines.push(`  - "${p.term}" (${p.mentions}x)`);
      }
    }

    if (o.reviewStats) {
      lines.push(`- Review sentiment: ${o.reviewStats.negativeRatio}% negative out of ${o.reviewStats.total} sampled`);
    }

    lines.push('');
  }

  // Action items section for AI agents
  lines.push('## Recommended Actions');
  lines.push('');

  const best = opportunities[0];
  if (best) {
    lines.push(`1. **Best opportunity: "${best.keyword}"** (score: ${best.opportunityScore})`);
    if (best.weaknesses.length > 0) {
      lines.push(`   - Exploit: ${best.weaknesses[0].detail}`);
    }
    if (best.painPoints.length > 0) {
      lines.push(`   - Address user complaints about: ${best.painPoints.slice(0, 3).map(p => `"${p.term}"`).join(', ')}`);
    }
    lines.push(`   - Monetization gap: ${best.monetization.paid === 0 ? 'No paid alternatives exist — premium positioning possible' : `${best.monetization.paid} paid apps exist`}`);
  }

  // Suggest app features based on pain points
  const allPainPoints = opportunities
    .flatMap(o => o.painPoints)
    .reduce((acc, p) => {
      const existing = acc.find(a => a.term === p.term);
      if (existing) existing.mentions += p.mentions;
      else acc.push({ ...p });
      return acc;
    }, [])
    .sort((a, b) => b.mentions - a.mentions);

  if (allPainPoints.length > 0) {
    lines.push('');
    lines.push('2. **Cross-niche pain points** (features users want across all scanned keywords):');
    for (const p of allPainPoints.slice(0, 10)) {
      lines.push(`   - "${p.term}" (${p.mentions} total mentions across niches)`);
    }
  }

  return lines.join('\n');
}

function formatCSV(report) {
  const { opportunities } = report;
  const headers = ['rank', 'keyword', 'score', 'difficulty', 'traffic', 'gplay_results', 'ios_results', 'free', 'paid', 'iap', 'weaknesses', 'negative_ratio'];
  const rows = opportunities.map((o, i) => [
    i + 1,
    `"${o.keyword}"`,
    o.opportunityScore,
    o.difficulty,
    o.traffic,
    o.gplayResults,
    o.iosResults,
    o.monetization.free,
    o.monetization.paid,
    o.monetization.iap,
    o.weaknesses.length,
    o.reviewStats?.negativeRatio || '',
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

// CLI
const format = process.argv[2] || 'ai';

if (process.argv[1]?.endsWith('report.js')) {
  const report = loadLatestReport();

  switch (format) {
    case 'ai':
    case 'markdown':
      console.log(formatForAI(report));
      break;
    case 'csv':
      console.log(formatCSV(report));
      break;
    case 'json':
      console.log(JSON.stringify(report.opportunities, null, 2));
      break;
    default:
      console.log('Usage: node src/report.js [ai|csv|json]');
      console.log('  ai   — Markdown report optimized for AI agent consumption (default)');
      console.log('  csv  — CSV for spreadsheets');
      console.log('  json — Raw JSON opportunities');
  }
}

export { formatForAI, formatCSV, loadLatestReport };
