// Unified wrapper around both store scrapers with rate limiting and retries
import gplay from 'google-play-scraper';
import store from 'app-store-scraper';

const DELAY_MS = 300; // delay between requests to avoid throttling
const MAX_RETRIES = 2;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function retry(fn, retries = MAX_RETRIES) {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === retries) throw err;
      await sleep(1000 * (i + 1)); // exponential-ish backoff
    }
  }
}

// --- Google Play ---

export async function gplaySearch(term, num = 30, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => gplay.search({ term, num, country, fullDetail: false }));
}

export async function gplaySuggest(term) {
  await sleep(DELAY_MS);
  return retry(() => gplay.suggest({ term }));
}

export async function gplayApp(appId, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => gplay.app({ appId, country }));
}

export async function gplayReviews(appId, num = 50, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => gplay.reviews({ appId, num, country, sort: gplay.sort.NEWEST }));
}

export async function gplayList(opts = {}) {
  await sleep(DELAY_MS);
  return retry(() => gplay.list({
    category: opts.category || gplay.category.APPLICATION,
    collection: opts.collection || gplay.collection.TOP_FREE,
    num: opts.num || 50,
    country: opts.country || 'us',
  }));
}

// --- Apple App Store ---

export async function iosSearch(term, num = 30, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => store.search({ term, num, country }));
}

export async function iosSuggest(term) {
  await sleep(DELAY_MS);
  return retry(() => store.suggest({ term }));
}

export async function iosApp(id, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => store.app({ id, country }));
}

export async function iosReviews(id, num = 50, country = 'us') {
  await sleep(DELAY_MS);
  return retry(() => store.reviews({ id, country, page: 1 }));
}

export async function iosList(opts = {}) {
  await sleep(DELAY_MS);
  return retry(() => store.list({
    collection: opts.collection || store.collection.TOP_FREE_IOS,
    category: opts.category || null,
    num: opts.num || 50,
    country: opts.country || 'us',
  }));
}

// --- iTunes Autocomplete (free, no auth, high quality suggestions) ---

export async function itunesAutocomplete(term, country = 'us') {
  await sleep(DELAY_MS);
  try {
    const url = `https://search.itunes.apple.com/WebObjects/MZSearchHints.woa/wa/hints?clientApplication=Software&term=${encodeURIComponent(term)}&country=${country}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data?.hints) {
      return data.hints.map(h => h.term || h);
    }
    return [];
  } catch {
    return [];
  }
}

// --- Normalization helpers ---

export function normalizeGplayApp(app) {
  return {
    store: 'google-play',
    appId: app.appId,
    title: app.title,
    developer: app.developer,
    score: app.score || 0,
    ratings: app.ratings || 0,
    reviews: app.reviews || 0,
    installs: app.maxInstalls || app.minInstalls || 0,
    free: app.free,
    price: app.price || 0,
    currency: app.currency || 'USD',
    genre: app.genre,
    icon: app.icon,
    url: app.url,
    updated: app.updated,
    version: app.version,
    description: app.summary || app.description || '',
    containsAds: app.adSupported || false,
    inAppPurchases: app.offersIAP || false,
  };
}

export function normalizeIosApp(app) {
  return {
    store: 'app-store',
    appId: app.id?.toString() || app.appId,
    title: app.title,
    developer: app.developer,
    score: app.score || 0,
    ratings: app.ratings || 0,
    reviews: app.reviews || 0,
    installs: null, // iOS doesn't expose install counts
    free: app.free,
    price: app.price || 0,
    currency: app.currency || 'USD',
    genre: app.primaryGenre || app.genre || '',
    icon: app.icon,
    url: app.url,
    updated: app.updated || app.currentVersionReleaseDate,
    version: app.version,
    description: app.description || '',
    containsAds: false,
    inAppPurchases: (app.ipadScreenshots?.length > 0) ? null : null, // not exposed
  };
}

export { gplay, store };
