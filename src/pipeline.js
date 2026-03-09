// FULL PIPELINE: Discovery → Scoring → Analysis → Opportunity Ranking
// Usage: node src/pipeline.js --seeds "habit tracker,mood journal,water reminder" [--country us] [--deep 5] [--expand]

import { discoverKeywords } from './discover.js';
import { scoreKeywords } from './score.js';
import { analyzeKeywords } from './analyze.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, '..', 'output');

function parseArgs(args) {
  const parsed = {
    seeds: [],
    country: 'us',
    deepAnalyze: 5, // how many top keywords to deep-analyze
    expandAlphabet: false,
    maxKeywords: 100,
    scoreTop: 30, // how many discovered keywords to score
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--seeds':
      case '-s':
        parsed.seeds = args[++i].split(',').map(s => s.trim());
        break;
      case '--country':
      case '-c':
        parsed.country = args[++i];
        break;
      case '--deep':
      case '-d':
        parsed.deepAnalyze = parseInt(args[++i], 10);
        break;
      case '--expand':
      case '-e':
        parsed.expandAlphabet = true;
        break;
      case '--max':
      case '-m':
        parsed.maxKeywords = parseInt(args[++i], 10);
        break;
      case '--score-top':
        parsed.scoreTop = parseInt(args[++i], 10);
        break;
      default:
        // Treat bare args as seeds
        if (!args[i].startsWith('-')) {
          parsed.seeds.push(args[i]);
        }
    }
  }

  return parsed;
}

function calculateOpportunityRank(score, analysis) {
  // Composite opportunity score from multiple signals:
  //  - High traffic + low difficulty = good
  //  - Many competitor weaknesses = good
  //  - High negative review ratio = good (unmet demand)
  //  - Stale competitors = good
  //  - Monetization gap (no paid alternatives) = moderate signal

  let rank = score.opportunity * 10; // base: 0-100

  if (analysis) {
    // Bonus for each weakness found
    for (const w of analysis.weaknesses) {
      if (w.severity === 'high') rank += 15;
      else if (w.severity === 'medium') rank += 8;
      else rank += 3;
    }

    // Bonus for high negative review ratio (user pain = opportunity)
    if (analysis.reviewStats.negativeRatio > 30) rank += 10;
    else if (analysis.reviewStats.negativeRatio > 20) rank += 5;

    // Bonus for many pain points (actionable complaints)
    rank += Math.min(10, analysis.painPoints.length * 2);
  }

  return Math.round(rank);
}

async function runPipeline(config) {
  const startTime = Date.now();

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║          APP FACTORY — OPPORTUNITY SCAN          ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log(`Seeds:    ${config.seeds.join(', ')}`);
  console.log(`Country:  ${config.country}`);
  console.log(`Alphabet: ${config.expandAlphabet ? 'Yes (thorough)' : 'No (quick)'}`);
  console.log('');

  // ═══════════════════════════════════════
  // PHASE 1: Keyword Discovery
  // ═══════════════════════════════════════
  console.log('━━━ PHASE 1: KEYWORD DISCOVERY ━━━');
  const discoveredKeywords = await discoverKeywords(config.seeds, {
    expandAlphabet: config.expandAlphabet,
    maxKeywords: config.maxKeywords,
  });
  console.log(`✓ Discovered ${discoveredKeywords.length} keywords\n`);

  // ═══════════════════════════════════════
  // PHASE 2: Keyword Scoring
  // ═══════════════════════════════════════
  console.log('━━━ PHASE 2: KEYWORD SCORING ━━━');
  const toScore = discoveredKeywords.slice(0, config.scoreTop);
  const scoredKeywords = await scoreKeywords(toScore, {
    country: config.country,
    concurrency: 2,
  });
  console.log(`✓ Scored ${scoredKeywords.length} keywords\n`);

  // ═══════════════════════════════════════
  // PHASE 3: Deep Competitor Analysis
  // ═══════════════════════════════════════
  console.log('━━━ PHASE 3: COMPETITOR ANALYSIS ━━━');
  const topOpportunities = scoredKeywords.slice(0, config.deepAnalyze);
  const analyses = await analyzeKeywords(
    topOpportunities.map(k => k.keyword),
    { country: config.country }
  );
  console.log(`✓ Analyzed ${analyses.length} niches\n`);

  // ═══════════════════════════════════════
  // PHASE 4: Opportunity Ranking
  // ═══════════════════════════════════════
  console.log('━━━ PHASE 4: OPPORTUNITY RANKING ━━━');

  // Merge scores + analysis into final ranked opportunities
  const opportunities = scoredKeywords.map(score => {
    const analysis = analyses.find(a => a.keyword === score.keyword) || null;
    const finalScore = calculateOpportunityRank(score, analysis);

    return {
      keyword: score.keyword,
      opportunityScore: finalScore,
      difficulty: score.difficulty,
      traffic: score.traffic,
      rawOpportunity: score.opportunity,
      gplayResults: score.gplayCount,
      iosResults: score.iosCount,
      monetization: score.monetization,
      weaknesses: analysis?.weaknesses || [],
      painPoints: analysis?.painPoints || [],
      reviewStats: analysis?.reviewStats || null,
      topApps: score.topApps,
      competitors: analysis?.competitors || null,
    };
  });

  // Sort by final opportunity score
  opportunities.sort((a, b) => b.opportunityScore - a.opportunityScore);

  // ═══════════════════════════════════════
  // OUTPUT
  // ═══════════════════════════════════════
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║               RESULTS                           ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
  console.log('Rank │ Score │ Diff │ Traffic │ Keyword');
  console.log('─────┼───────┼──────┼─────────┼─────────────────────────');

  for (let i = 0; i < opportunities.length; i++) {
    const o = opportunities[i];
    const rank = String(i + 1).padStart(3);
    const score = String(o.opportunityScore).padStart(5);
    const diff = o.difficulty.toFixed(1).padStart(4);
    const traff = o.traffic.toFixed(1).padStart(5);
    console.log(`  ${rank} │ ${score} │ ${diff} │  ${traff}  │ ${o.keyword}`);
  }

  // Print details for top opportunities
  console.log('');
  console.log('━━━ TOP OPPORTUNITY DETAILS ━━━');
  for (const o of opportunities.slice(0, config.deepAnalyze)) {
    console.log(`\n┌─ "${o.keyword}" (Score: ${o.opportunityScore})`);
    console.log(`│  Difficulty: ${o.difficulty}/10  Traffic: ${o.traffic}/10`);
    console.log(`│  Google Play: ${o.gplayResults} apps  |  App Store: ${o.iosResults} apps`);
    console.log(`│  Monetization: ${o.monetization.free} free, ${o.monetization.paid} paid, ${o.monetization.iap} IAP, ${o.monetization.ads} ads`);

    if (o.weaknesses.length > 0) {
      console.log(`│  Weaknesses:`);
      for (const w of o.weaknesses) {
        console.log(`│    [${w.severity.toUpperCase()}] ${w.detail}`);
      }
    }

    if (o.painPoints.length > 0) {
      console.log(`│  User pain points (from negative reviews):`);
      for (const p of o.painPoints.slice(0, 5)) {
        console.log(`│    • "${p.term}" (${p.mentions}x mentioned)`);
      }
    }

    if (o.reviewStats) {
      console.log(`│  Reviews: ${o.reviewStats.total} sampled, ${o.reviewStats.negativeRatio}% negative`);
    }

    if (o.topApps.length > 0) {
      console.log(`│  Top competitors:`);
      for (const app of o.topApps.slice(0, 5)) {
        const stars = app.score ? `${app.score.toFixed(1)}★` : 'N/A';
        const installs = app.installs ? `${(app.installs / 1000).toFixed(0)}k installs` : '';
        console.log(`│    • ${app.title} (${app.store}) — ${stars}, ${app.ratings || 0} ratings ${installs}`);
      }
    }

    console.log(`└──`);
  }

  // Save full results as JSON
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `scan-${config.seeds[0]?.replace(/\s+/g, '_') || 'unknown'}-${timestamp}.json`;
  const filepath = join(OUTPUT_DIR, filename);

  const report = {
    meta: {
      timestamp: new Date().toISOString(),
      seeds: config.seeds,
      country: config.country,
      elapsedSeconds: parseFloat(elapsed),
      discoveredKeywords: discoveredKeywords.length,
      scoredKeywords: scoredKeywords.length,
      analyzedKeywords: analyses.length,
    },
    opportunities,
    allDiscoveredKeywords: discoveredKeywords,
    allScoredKeywords: scoredKeywords,
  };

  writeFileSync(filepath, JSON.stringify(report, null, 2));
  console.log(`\n📄 Full report saved to: ${filepath}`);
  console.log(`⏱  Completed in ${elapsed}s`);

  return report;
}

// CLI entry
const config = parseArgs(process.argv.slice(2));

if (config.seeds.length === 0) {
  console.log(`
APP FACTORY — Opportunity Scanner

Usage:
  node src/pipeline.js --seeds "habit tracker,mood journal,water reminder"
  node src/pipeline.js -s "fitness,workout" --country us --deep 10 --expand

Options:
  --seeds, -s      Comma-separated seed keywords (required)
  --country, -c    Country code (default: us)
  --deep, -d       How many top keywords to deep-analyze (default: 5)
  --expand, -e     Enable alphabet expansion for more keywords (slower)
  --max, -m        Max keywords to discover (default: 100)
  --score-top      How many discovered keywords to score (default: 30)

Examples:
  Quick scan:    node src/pipeline.js -s "habit tracker"
  Deep scan:     node src/pipeline.js -s "habit tracker,daily routine,self improvement" -e -d 10
  Specific niche: node src/pipeline.js -s "pet care,dog training" --score-top 50 --deep 8
`);
  process.exit(0);
}

runPipeline(config).catch(err => {
  console.error('\nPipeline failed:', err);
  process.exit(1);
});
