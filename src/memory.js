import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';

const DATA_DIR = process.env.DATA_DIR || process.cwd();
const MEMORY_DIR = join(DATA_DIR, 'memory');

const CATEGORIES = ['patterns', 'failures', 'revenue', 'store_reviews', 'meta'];

const DEFAULTS = {
  patterns: { builds: [], fixes: [], conventions: [] },
  failures: { errors: [], rollbacks: [], deadEnds: [] },
  revenue: { apps: {}, totals: { daily: 0, monthly: 0 } },
  store_reviews: { apps: {} },
  meta: { totalCycles: 0, totalApps: 0, lastScan: null }
};

function ensureMemoryDir() {
  if (!existsSync(MEMORY_DIR)) mkdirSync(MEMORY_DIR, { recursive: true });
}

export function readMemory(category) {
  ensureMemoryDir();
  const filePath = join(MEMORY_DIR, `${category}.json`);
  try {
    const raw = readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return DEFAULTS[category] || {};
  }
}

export function writeMemory(category, data) {
  ensureMemoryDir();
  const filePath = join(MEMORY_DIR, `${category}.json`);
  try {
    writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(`Failed to write memory/${category}.json:`, err.message);
  }
}

export function updateMemory(category, key, value) {
  const data = readMemory(category);
  data[key] = value;
  writeMemory(category, data);
  return data;
}

export function getAllMemory() {
  ensureMemoryDir();
  const combined = {};
  try {
    const files = readdirSync(MEMORY_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      const category = file.replace('.json', '');
      combined[category] = readMemory(category);
    }
  } catch (err) {
    console.error('Failed to read memory directory:', err.message);
  }
  // Ensure all default categories exist in result
  for (const cat of CATEGORIES) {
    if (!(cat in combined)) {
      combined[cat] = DEFAULTS[cat] || {};
    }
  }
  return combined;
}
