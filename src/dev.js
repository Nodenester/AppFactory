// Recursive build-test loop
// Starts the Expo web server, runs Playwright tests, outputs screenshots
// Designed to be called repeatedly by an AI agent:
//   1. Agent edits code
//   2. Agent runs: node src/dev.js apps/MyApp
//   3. Agent reads screenshots
//   4. Agent fixes issues
//   5. Goto 1
//
// Usage: node src/dev.js <app-dir> [--port 8099] [--start] [--stop] [--test-only]

import { execSync, spawn } from 'child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

function parseArgs(args) {
  const parsed = { appDir: null, port: 8099, start: false, stop: false, testOnly: false };
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--port': parsed.port = parseInt(args[++i], 10); break;
      case '--start': parsed.start = true; break;
      case '--stop': parsed.stop = true; break;
      case '--test-only': parsed.testOnly = true; break;
      default:
        if (!args[i].startsWith('-')) parsed.appDir = args[i];
    }
  }
  return parsed;
}

function isServerRunning(port) {
  try {
    execSync(`curl -s -o /dev/null -w "%{http_code}" http://localhost:${port}/`, { stdio: 'pipe' });
    return true;
  } catch { return false; }
}

function startServer(appDir, port) {
  console.log(`[DEV] Starting Expo web server on port ${port}...`);
  const child = spawn('npx', ['expo', 'start', '--web', '--port', String(port)], {
    cwd: appDir,
    stdio: 'pipe',
    shell: true,
    detached: false,
  });

  // Write PID for cleanup
  writeFileSync(join(ROOT, '.dev-server-pid'), String(child.pid));

  return new Promise((resolve) => {
    let output = '';
    child.stdout.on('data', (data) => {
      output += data.toString();
      if (output.includes('Logs will appear') || output.includes('Bundled')) {
        console.log(`[DEV] Server ready on http://localhost:${port}`);
        resolve(child);
      }
    });
    child.stderr.on('data', (data) => {
      output += data.toString();
    });

    // Timeout fallback
    setTimeout(() => {
      if (isServerRunning(port)) {
        console.log(`[DEV] Server detected on port ${port}`);
        resolve(child);
      } else {
        console.log(`[DEV] Server output so far:\n${output.slice(-500)}`);
        resolve(child);
      }
    }, 15000);
  });
}

async function runTests(port, screenshotDir) {
  mkdirSync(screenshotDir, { recursive: true });
  const url = `http://localhost:${port}`;

  console.log(`[DEV] Testing ${url}...`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();

  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const results = { screens: [], errors: [], passed: true };

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000);

    // Screenshot current screen
    const homePath = join(screenshotDir, '01-current.png');
    await page.screenshot({ path: homePath });
    const homeText = await page.textContent('body') || '';
    results.screens.push({ name: 'current', screenshot: homePath, text: homeText.trim().substring(0, 300) });
    console.log(`[DEV] Screenshot: 01-current.png`);

    // Find and click all tabs
    const tabTexts = await page.locator('[role="tab"], [data-testid*="tab"]').allTextContents().catch(() => []);

    // Try common tab names
    for (const tabName of ['Rooms', 'Settings', 'Profile', 'Add', 'History', 'Stats', 'Today', 'Home']) {
      const tab = page.locator(`text="${tabName}"`).first();
      if (await tab.isVisible().catch(() => false)) {
        await tab.click();
        await page.waitForTimeout(800);
        const idx = results.screens.length + 1;
        const path = join(screenshotDir, `${String(idx).padStart(2, '0')}-${tabName.toLowerCase()}.png`);
        await page.screenshot({ path });
        const text = await page.textContent('body') || '';
        results.screens.push({ name: tabName, screenshot: path, text: text.trim().substring(0, 300) });
        console.log(`[DEV] Screenshot: ${String(idx).padStart(2, '0')}-${tabName.toLowerCase()}.png`);
      }
    }

    // Check for error displays on page
    const errorElements = await page.locator('text=/error|Error|ERROR|failed|Failed/').count().catch(() => 0);
    if (errorElements > 0) {
      results.passed = false;
      results.errors.push(`Found ${errorElements} error-like text elements on page`);
    }

  } catch (err) {
    results.passed = false;
    results.errors.push(`Navigation failed: ${err.message}`);
    const errorPath = join(screenshotDir, 'error.png');
    await page.screenshot({ path: errorPath }).catch(() => {});
    results.screens.push({ name: 'error', screenshot: errorPath, text: err.message });
  }

  // Add console errors
  if (errors.length > 0) {
    results.passed = false;
    results.errors.push(...errors.map(e => `Console: ${e.substring(0, 200)}`));
  }

  await browser.close();

  return results;
}

async function main() {
  const config = parseArgs(process.argv.slice(2));

  if (!config.appDir) {
    console.log(`
DEV LOOP — Build & Test

Usage:
  node src/dev.js apps/MyApp           # Test (server must be running)
  node src/dev.js apps/MyApp --start   # Start server + test
  node src/dev.js --stop               # Kill dev server

The AI agent workflow:
  1. Edit code
  2. node src/dev.js apps/MyApp
  3. Read screenshots in apps/MyApp/screenshots/
  4. Fix issues, goto 1
`);
    process.exit(0);
  }

  const appDir = resolve(config.appDir);
  if (!existsSync(appDir)) {
    console.error(`App not found: ${appDir}`);
    process.exit(1);
  }

  const screenshotDir = join(appDir, 'screenshots');

  // Stop server if requested
  if (config.stop) {
    try {
      const pid = readFileSync(join(ROOT, '.dev-server-pid'), 'utf-8').trim();
      execSync(`taskkill /F /PID ${pid} /T 2>/dev/null || kill ${pid} 2>/dev/null`, { stdio: 'pipe' });
      console.log('[DEV] Server stopped.');
    } catch { console.log('[DEV] No server to stop.'); }
    return;
  }

  // Start server if needed
  let serverProcess = null;
  if (config.start || !isServerRunning(config.port)) {
    serverProcess = await startServer(appDir, config.port);
    await new Promise(r => setTimeout(r, 3000)); // extra buffer for bundling
  }

  // Run tests
  const results = await runTests(config.port, screenshotDir);

  // Report
  console.log('');
  console.log(`[DEV] ═══════════ TEST RESULTS ═══════════`);
  console.log(`[DEV] Status: ${results.passed ? 'PASS' : 'FAIL'}`);
  console.log(`[DEV] Screens captured: ${results.screens.length}`);

  for (const screen of results.screens) {
    console.log(`[DEV]   ${screen.name}: ${screen.screenshot}`);
    console.log(`[DEV]     Text: "${screen.text.substring(0, 100)}..."`);
  }

  if (results.errors.length > 0) {
    console.log(`[DEV] Errors:`);
    for (const err of results.errors) {
      console.log(`[DEV]   ✗ ${err}`);
    }
  }

  console.log(`[DEV] Screenshots: ${screenshotDir}`);

  // Write results as JSON for agent consumption
  writeFileSync(
    join(screenshotDir, 'results.json'),
    JSON.stringify(results, null, 2)
  );

  // Don't kill server — leave it running for next iteration
}

main().catch(err => {
  console.error('[DEV] Fatal:', err);
  process.exit(1);
});
