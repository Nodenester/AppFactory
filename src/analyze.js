// PHASE 3: Deep Competitor Analysis
// For the top opportunity keywords, pull detailed competitor data
// including reviews, update freshness, and weakness detection

import {
  gplaySearch,
  iosSearch,
  gplayReviews,
  iosReviews,
  normalizeGplayApp,
  normalizeIosApp,
} from './stores.js';

// Extract common complaints from negative reviews
function extractPainPoints(reviews) {
  const negativeReviews = reviews.filter(r => (r.score || r.rating || 5) <= 2);
  if (negativeReviews.length === 0) return [];

  // Simple keyword frequency from negative reviews
  const wordCounts = new Map();
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'it', 'i', 'my', 'me', 'to', 'and', 'of', 'in',
    'for', 'on', 'this', 'that', 'was', 'not', 'but', 'with', 'so', 'app',
    'just', 'dont', "don't", 'have', 'has', 'had', 'do', 'does', 'did', 'be',
    'been', 'being', 'will', 'would', 'could', 'should', 'can', 'get', 'got',
    'are', 'were', 'am', 'very', 'too', 'also', 'than', 'then', 'when', 'what',
    'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other',
    'some', 'such', 'no', 'nor', 'only', 'own', 'same', 'which', 'you', 'your',
    'we', 'they', 'them', 'if', 'or', 'as', 'at', 'by', 'from', 'up', 'out',
    'about', "it's", 'its', 'like', 'even', 'one', 'use', 'used', 'using',
    'don', 'won', 'didn', 'isn', 'wasn', 'doesn', 'aren', 'weren', 'hasn',
    'hadn', 'couldn', 'wouldn', 'shouldn', 'can', 'want', 'really', 'much',
    'still', 'thing', 'things', 'way', 'make', 'made', 'well', 'good', 'bad',
    'great', 'nice', 'best', 'better', 'worst', 'lot', 'time', 'day', 'days',
    'need', 'keep', 'try', 'tried', 'work', 'works', 'working', 'went', 'going',
    'back', 'now', 'new', 'old', 'first', 'last', 'long', 'right', 'put',
    'never', 'always', 'since', 'after', 'before', 'here', 'there', 'where',
    'why', 'because', 'many', 'much', 'just', 'already', 'actually', 'able',
    'free', 'give', 'take', 'see', 'say', 'said', 'tell', 'told', 'know',
    'think', 'thought', 'find', 'found', 'came', 'come', 'let', 'start',
    'started', 'stop', 'stopped', 'update', 'updated', 'version', 'star',
    'stars', 'review', 'rate', 'rated', 'rating', 'download', 'downloaded',
  ]);

  for (const review of negativeReviews) {
    const text = (review.text || review.body || '').toLowerCase();
    const words = text.split(/\W+/).filter(w => w.length > 2 && !stopWords.has(w));
    for (const word of words) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
  }

  // Build bigrams for more meaningful phrases
  for (const review of negativeReviews) {
    const text = (review.text || review.body || '').toLowerCase();
    const words = text.split(/\W+/).filter(w => w.length > 1);
    for (let i = 0; i < words.length - 1; i++) {
      if (stopWords.has(words[i]) || stopWords.has(words[i + 1])) continue;
      const bigram = `${words[i]} ${words[i + 1]}`;
      wordCounts.set(bigram, (wordCounts.get(bigram) || 0) + 1);
    }
  }

  return [...wordCounts.entries()]
    .filter(([, count]) => count >= 2) // mentioned at least twice
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([term, count]) => ({ term, mentions: count }));
}

// Analyze weakness signals for a set of apps
function analyzeWeaknesses(apps) {
  const now = Date.now();
  const weaknesses = [];

  // Check average rating
  const ratings = apps.map(a => a.score).filter(r => r > 0);
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
  if (avgRating < 4.0) {
    weaknesses.push({
      type: 'low_ratings',
      detail: `Average rating ${avgRating.toFixed(1)}/5.0 — users are unsatisfied`,
      severity: avgRating < 3.5 ? 'high' : 'medium',
    });
  }

  // Check staleness (days since last update)
  const updateAges = apps
    .map(a => {
      if (!a.updated) return null;
      const d = typeof a.updated === 'number' ? a.updated : new Date(a.updated).getTime();
      return isNaN(d) ? null : (now - d) / (1000 * 60 * 60 * 24);
    })
    .filter(a => a !== null);

  if (updateAges.length > 0) {
    const avgAge = updateAges.reduce((a, b) => a + b, 0) / updateAges.length;
    if (avgAge > 180) {
      weaknesses.push({
        type: 'stale_competitors',
        detail: `Average ${Math.round(avgAge)} days since last update — competitors may be abandoned`,
        severity: avgAge > 365 ? 'high' : 'medium',
      });
    }
  }

  // Check if market is dominated by a few big players
  const topByRatings = [...apps].sort((a, b) => (b.ratings || 0) - (a.ratings || 0));
  if (topByRatings.length >= 3) {
    const top1Ratings = topByRatings[0]?.ratings || 0;
    const rest = topByRatings.slice(1);
    const avgRestRatings = rest.reduce((s, a) => s + (a.ratings || 0), 0) / rest.length;
    if (top1Ratings > avgRestRatings * 10 && avgRestRatings < 5000) {
      weaknesses.push({
        type: 'fragmented_market',
        detail: `One dominant app (${top1Ratings} ratings) but weak followers (avg ${Math.round(avgRestRatings)}) — room for a strong #2`,
        severity: 'medium',
      });
    }
  }

  // Check if all apps are free (potential for premium positioning)
  const paidApps = apps.filter(a => a.price > 0);
  if (paidApps.length === 0 && apps.length >= 5) {
    weaknesses.push({
      type: 'no_paid_alternatives',
      detail: 'All top apps are free — potential for a premium, ad-free alternative',
      severity: 'low',
    });
  }

  return weaknesses;
}

// Deep analyze a single keyword
export async function analyzeKeyword(keyword, country = 'us') {
  console.log(`  [ANALYZE] Deep diving: "${keyword}"`);

  // Get top apps from both stores
  const [gplayResults, iosResults] = await Promise.all([
    gplaySearch(keyword, 15, country).catch(() => []),
    iosSearch(keyword, 15, country).catch(() => []),
  ]);

  const gplayApps = (gplayResults || []).map(normalizeGplayApp);
  const iosApps = (iosResults || []).map(normalizeIosApp);

  // Get reviews for top 3 apps from each store
  const topGplay = gplayApps.slice(0, 3);
  const topIos = iosApps.slice(0, 3);

  const reviewPromises = [
    ...topGplay.map(a =>
      gplayReviews(a.appId, 40, country)
        .then(res => ({ appId: a.appId, store: 'google-play', reviews: res?.data || res || [] }))
        .catch(() => ({ appId: a.appId, store: 'google-play', reviews: [] }))
    ),
    ...topIos.map(a =>
      iosReviews(a.appId, 40, country)
        .then(res => ({ appId: a.appId, store: 'app-store', reviews: res || [] }))
        .catch(() => ({ appId: a.appId, store: 'app-store', reviews: [] }))
    ),
  ];

  const reviewResults = await Promise.all(reviewPromises);

  // Aggregate all reviews
  const allReviews = reviewResults.flatMap(r => r.reviews || []);
  const painPoints = extractPainPoints(allReviews);

  // Analyze competitor weaknesses
  const allApps = [...gplayApps, ...iosApps];
  const weaknesses = analyzeWeaknesses(allApps);

  // Monetization breakdown
  const monetization = {
    free: allApps.filter(a => a.free !== false && (!a.price || a.price === 0)).length,
    paid: allApps.filter(a => a.price > 0).length,
    iap: allApps.filter(a => a.inAppPurchases).length,
    ads: allApps.filter(a => a.containsAds).length,
  };

  // Review summary stats
  const negativeCount = allReviews.filter(r => (r.score || r.rating || 5) <= 2).length;
  const positiveCount = allReviews.filter(r => (r.score || r.rating || 0) >= 4).length;

  return {
    keyword,
    competitors: {
      googlePlay: gplayApps.slice(0, 10).map(a => ({
        title: a.title,
        appId: a.appId,
        score: a.score,
        ratings: a.ratings,
        installs: a.installs,
        price: a.price,
        updated: a.updated,
        developer: a.developer,
      })),
      appStore: iosApps.slice(0, 10).map(a => ({
        title: a.title,
        appId: a.appId,
        score: a.score,
        ratings: a.ratings,
        price: a.price,
        updated: a.updated,
        developer: a.developer,
      })),
    },
    weaknesses,
    painPoints,
    monetization,
    reviewStats: {
      total: allReviews.length,
      negative: negativeCount,
      positive: positiveCount,
      negativeRatio: allReviews.length ? Math.round((negativeCount / allReviews.length) * 100) : 0,
    },
  };
}

// Analyze multiple keywords
export async function analyzeKeywords(keywords, options = {}) {
  const { country = 'us' } = options;

  console.log(`[ANALYZE] Deep analyzing ${keywords.length} keywords...`);
  const results = [];

  // Sequential to be respectful of rate limits (analysis is heavy)
  for (const keyword of keywords) {
    const term = typeof keyword === 'string' ? keyword : keyword.keyword || keyword.term;
    try {
      const analysis = await analyzeKeyword(term, country);
      results.push(analysis);
    } catch (err) {
      console.warn(`  [WARN] Analysis failed for "${term}": ${err.message}`);
    }
  }

  return results;
}

// CLI entry point
if (process.argv[1]?.endsWith('analyze.js')) {
  const keywords = process.argv.slice(2);
  if (keywords.length === 0) {
    console.log('Usage: node src/analyze.js "habit tracker" "mood journal"');
    process.exit(1);
  }

  analyzeKeywords(keywords)
    .then(results => {
      console.log('\n=== COMPETITOR ANALYSIS ===');
      for (const r of results) {
        console.log(`\n--- ${r.keyword} ---`);
        console.log(`Weaknesses: ${r.weaknesses.length}`);
        for (const w of r.weaknesses) {
          console.log(`  [${w.severity.toUpperCase()}] ${w.type}: ${w.detail}`);
        }
        console.log(`Pain points from reviews:`);
        for (const p of r.painPoints.slice(0, 5)) {
          console.log(`  "${p.term}" (${p.mentions}x)`);
        }
        console.log(`Reviews: ${r.reviewStats.total} total, ${r.reviewStats.negativeRatio}% negative`);
      }
    })
    .catch(err => {
      console.error('Analysis failed:', err.message);
      process.exit(1);
    });
}
