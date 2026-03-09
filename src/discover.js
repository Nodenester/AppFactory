// PHASE 1: Keyword Discovery
// Takes seed terms/categories and expands them into a broad keyword list
// using autocomplete suggestions from both stores

import {
  gplaySuggest,
  iosSuggest,
  itunesAutocomplete,
} from './stores.js';

// Expand a single seed into suggestions from both stores
async function expandSeed(seed) {
  const [gplaySuggestions, iosSuggestions, itunesSuggestions] = await Promise.all([
    gplaySuggest(seed).catch(() => []),
    iosSuggest(seed).catch(() => []),
    itunesAutocomplete(seed).catch(() => []),
  ]);

  // Normalize — gplay returns strings, ios returns objects, itunes returns strings
  const gplayTerms = (gplaySuggestions || []).map(s => typeof s === 'string' ? s : s.term || String(s));
  const iosTerms = (iosSuggestions || []).map(s => typeof s === 'string' ? s : s.term || String(s));
  const itunesTerms = (itunesSuggestions || []).map(s => typeof s === 'string' ? s : s.term || String(s));

  return { gplayTerms, iosTerms, itunesTerms };
}

// Alphabet expansion: append a-z to seed and get suggestions for each
async function alphabetExpand(seed, storeSuggestFn) {
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const results = [];

  // Do in batches of 5 to avoid hammering
  for (let i = 0; i < letters.length; i += 5) {
    const batch = letters.slice(i, i + 5);
    const batchResults = await Promise.all(
      batch.map(letter =>
        storeSuggestFn(`${seed} ${letter}`).catch(() => [])
      )
    );
    for (const suggestions of batchResults) {
      for (const s of suggestions || []) {
        const term = typeof s === 'string' ? s : s.term || String(s);
        results.push(term);
      }
    }
  }

  return results;
}

// Score keywords by how many sources they appear in (cross-store = higher signal)
function scoreByOccurrence(allTerms) {
  const counts = new Map();
  for (const term of allTerms) {
    const normalized = term.toLowerCase().trim();
    if (normalized.length < 2) continue;
    counts.set(normalized, (counts.get(normalized) || 0) + 1);
  }

  return [...counts.entries()]
    .map(([term, count]) => ({ term, crossStoreScore: count }))
    .sort((a, b) => b.crossStoreScore - a.crossStoreScore);
}

// Main discovery function
export async function discoverKeywords(seeds, options = {}) {
  const {
    expandAlphabet = false, // set true for deeper discovery (slower)
    maxKeywords = 200,
  } = options;

  console.log(`[DISCOVER] Starting keyword discovery for ${seeds.length} seeds...`);

  const allTerms = [];

  for (const seed of seeds) {
    console.log(`[DISCOVER] Expanding seed: "${seed}"`);

    const { gplayTerms, iosTerms, itunesTerms } = await expandSeed(seed);

    // Tag source for cross-store scoring
    allTerms.push(...gplayTerms.map(t => t.toLowerCase().trim()));
    allTerms.push(...iosTerms.map(t => t.toLowerCase().trim()));
    allTerms.push(...itunesTerms.map(t => t.toLowerCase().trim()));

    console.log(`  → Google Play: ${gplayTerms.length} suggestions`);
    console.log(`  → App Store:   ${iosTerms.length} suggestions`);
    console.log(`  → iTunes AC:   ${itunesTerms.length} suggestions`);

    if (expandAlphabet) {
      console.log(`  → Running alphabet expansion on Google Play...`);
      const alphabetTerms = await alphabetExpand(seed, gplaySuggest);
      allTerms.push(...alphabetTerms.map(t => t.toLowerCase().trim()));
      console.log(`  → Alphabet expansion: ${alphabetTerms.length} additional terms`);
    }
  }

  // Also add the original seeds
  for (const seed of seeds) {
    allTerms.push(seed.toLowerCase().trim());
  }

  // Score and deduplicate
  const scored = scoreByOccurrence(allTerms);
  const topKeywords = scored.slice(0, maxKeywords);

  console.log(`[DISCOVER] Found ${scored.length} unique keywords, returning top ${topKeywords.length}`);

  return topKeywords;
}

// CLI entry point
if (process.argv[1]?.endsWith('discover.js')) {
  const seeds = process.argv.slice(2);
  if (seeds.length === 0) {
    console.log('Usage: node src/discover.js "habit tracker" "daily planner" "mood journal"');
    process.exit(1);
  }

  discoverKeywords(seeds, { expandAlphabet: false })
    .then(keywords => {
      console.log('\n=== TOP KEYWORDS ===');
      for (const kw of keywords.slice(0, 50)) {
        console.log(`  ${kw.crossStoreScore}x  ${kw.term}`);
      }
    })
    .catch(err => {
      console.error('Discovery failed:', err.message);
      process.exit(1);
    });
}
