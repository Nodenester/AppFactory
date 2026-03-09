// PHASE 2: Keyword Scoring
// For each keyword, calculate difficulty and traffic estimates
// based on the top apps in search results

import {
  gplaySearch,
  iosSearch,
  normalizeGplayApp,
  normalizeIosApp,
} from './stores.js';

// Calculate how many top apps have the keyword in their title
function titleMatchScore(apps, keyword) {
  const kw = keyword.toLowerCase();
  const words = kw.split(/\s+/);
  let exact = 0, broad = 0, partial = 0;

  for (const app of apps) {
    const title = (app.title || '').toLowerCase();
    if (title.includes(kw)) {
      exact++;
    } else if (words.every(w => title.includes(w))) {
      broad++;
    } else if (words.some(w => title.includes(w))) {
      partial++;
    }
  }

  // Score 0-10: more title matches = harder to compete
  const total = apps.length || 1;
  return Math.min(10, ((exact * 10 + broad * 5 + partial * 2.5) / total));
}

// Score based on average ratings of top apps (higher = harder)
function ratingScore(apps) {
  const ratings = apps.map(a => a.score || 0).filter(r => r > 0);
  if (ratings.length === 0) return 1;
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return Math.min(10, avg * 2); // 5.0 avg = 10 score
}

// Score based on review/rating count (more reviews = more established = harder)
function establishmentScore(apps) {
  const counts = apps.map(a => a.ratings || a.reviews || 0);
  if (counts.length === 0) return 1;
  const avg = counts.reduce((a, b) => a + b, 0) / counts.length;

  // Normalize: 100k+ avg reviews = 10, 0 = 1
  return Math.min(10, 1 + 9 * (Math.min(avg, 100000) / 100000));
}

// Score based on how recently top apps were updated (stale = easier)
function stalenessScore(apps) {
  const now = Date.now();
  const ages = apps
    .map(a => {
      if (!a.updated) return null;
      const updated = typeof a.updated === 'number' ? a.updated : new Date(a.updated).getTime();
      if (isNaN(updated)) return null;
      return (now - updated) / (1000 * 60 * 60 * 24); // days since update
    })
    .filter(a => a !== null);

  if (ages.length === 0) return 5; // neutral
  const avgDays = ages.reduce((a, b) => a + b, 0) / ages.length;

  // More days since update = staler = EASIER (lower difficulty)
  // 0 days = 10 (fresh competition), 500+ days = 1 (stale, opportunity)
  return Math.max(1, 10 - (avgDays / 500) * 9);
}

// Count how many apps are free vs paid vs IAP
function monetizationAnalysis(apps) {
  let free = 0, paid = 0, iap = 0, ads = 0;
  for (const app of apps) {
    if (app.free !== false && (app.price === 0 || !app.price)) free++;
    else paid++;
    if (app.inAppPurchases) iap++;
    if (app.containsAds) ads++;
  }
  return { free, paid, iap, ads, total: apps.length };
}

// Main difficulty score (1-10, higher = harder to compete)
function calculateDifficulty(apps, keyword) {
  const titleW = 4;
  const ratingW = 2;
  const establishW = 5;
  const stalenessW = 1;

  const scores = [
    titleMatchScore(apps, keyword),
    ratingScore(apps),
    establishmentScore(apps),
    stalenessScore(apps),
  ];
  const weights = [titleW, ratingW, establishW, stalenessW];

  const weightedSum = scores.reduce((sum, s, i) => sum + s * weights[i], 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const minPossible = 1 * totalWeight;
  const maxPossible = 10 * totalWeight;

  return 1 + 9 * (weightedSum - minPossible) / (maxPossible - minPossible);
}

// Traffic estimate based on number of results and competition
function estimateTraffic(gplayApps, iosApps, keyword) {
  // More results in both stores = more popular keyword
  const gplayCount = gplayApps.length;
  const iosCount = iosApps.length;

  // Combine signals
  const resultScore = Math.min(10, (gplayCount + iosCount) / 6);

  // Short keywords tend to have more traffic
  const lengthScore = Math.max(1, 10 - keyword.split(/\s+/).length * 1.5);

  // If top apps have many installs/reviews, the keyword has traffic
  const allApps = [...gplayApps, ...iosApps];
  const installSignal = allApps.reduce((sum, a) => {
    return sum + (a.installs || a.ratings || 0);
  }, 0);
  const installScore = Math.min(10, 1 + Math.log10(Math.max(1, installSignal)) * 1.2);

  return (resultScore * 3 + lengthScore * 1 + installScore * 5) / 9;
}

// Score a single keyword across both stores
export async function scoreKeyword(keyword, country = 'us') {
  // Search both stores
  const [gplayResults, iosResults] = await Promise.all([
    gplaySearch(keyword, 20, country).catch(() => []),
    iosSearch(keyword, 20, country).catch(() => []),
  ]);

  const gplayApps = (gplayResults || []).map(normalizeGplayApp);
  const iosApps = (iosResults || []).map(normalizeIosApp);
  const allApps = [...gplayApps, ...iosApps];

  if (allApps.length === 0) {
    return {
      keyword,
      difficulty: 0,
      traffic: 0,
      opportunity: 0,
      gplayCount: 0,
      iosCount: 0,
      topApps: [],
      monetization: { free: 0, paid: 0, iap: 0, ads: 0, total: 0 },
    };
  }

  const difficulty = calculateDifficulty(allApps, keyword);
  const traffic = estimateTraffic(gplayApps, iosApps, keyword);

  // OPPORTUNITY = high traffic + low difficulty
  // Scale: 0-10, higher = better opportunity
  const opportunity = Math.max(0, Math.min(10, traffic * 1.5 - difficulty * 0.8));

  const monetization = monetizationAnalysis(allApps);

  // Top 5 apps from each store for reference
  const topApps = allApps
    .sort((a, b) => (b.ratings || 0) - (a.ratings || 0))
    .slice(0, 10)
    .map(a => ({
      store: a.store,
      title: a.title,
      appId: a.appId,
      score: a.score,
      ratings: a.ratings,
      installs: a.installs,
      price: a.price,
      updated: a.updated,
    }));

  return {
    keyword,
    difficulty: Math.round(difficulty * 10) / 10,
    traffic: Math.round(traffic * 10) / 10,
    opportunity: Math.round(opportunity * 10) / 10,
    gplayCount: gplayApps.length,
    iosCount: iosApps.length,
    topApps,
    monetization,
  };
}

// Score multiple keywords
export async function scoreKeywords(keywords, options = {}) {
  const { country = 'us', concurrency = 2 } = options;

  console.log(`[SCORE] Scoring ${keywords.length} keywords...`);
  const results = [];

  // Process in batches to respect rate limits
  for (let i = 0; i < keywords.length; i += concurrency) {
    const batch = keywords.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(kw => {
        const term = typeof kw === 'string' ? kw : kw.term;
        return scoreKeyword(term, country).catch(err => {
          console.warn(`  [WARN] Failed to score "${term}": ${err.message}`);
          return null;
        });
      })
    );

    for (const result of batchResults) {
      if (result) results.push(result);
    }

    const done = Math.min(i + concurrency, keywords.length);
    console.log(`  [SCORE] ${done}/${keywords.length} scored`);
  }

  // Sort by opportunity score (descending)
  results.sort((a, b) => b.opportunity - a.opportunity);

  return results;
}

// CLI entry point
if (process.argv[1]?.endsWith('score.js')) {
  const keywords = process.argv.slice(2);
  if (keywords.length === 0) {
    console.log('Usage: node src/score.js "habit tracker" "mood journal" "water reminder"');
    process.exit(1);
  }

  scoreKeywords(keywords)
    .then(results => {
      console.log('\n=== KEYWORD SCORES ===');
      console.log('Keyword | Difficulty | Traffic | Opportunity | GP | iOS');
      console.log('--------|------------|---------|-------------|----|----|');
      for (const r of results) {
        console.log(
          `${r.keyword.padEnd(30)} | ${r.difficulty.toFixed(1).padStart(5)} | ${r.traffic.toFixed(1).padStart(5)} | ${r.opportunity.toFixed(1).padStart(5)} | ${String(r.gplayCount).padStart(3)} | ${String(r.iosCount).padStart(3)}`
        );
      }
    })
    .catch(err => {
      console.error('Scoring failed:', err.message);
      process.exit(1);
    });
}
