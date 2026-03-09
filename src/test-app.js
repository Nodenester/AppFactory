// Visual test runner: launches Playwright, screenshots the app, reports what it sees
// Usage: node src/test-app.js [url] [output-dir]

import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const url = process.argv[2] || 'http://localhost:8099';
const outputDir = process.argv[3] || join(__dirname, '..', 'output', 'screenshots');

mkdirSync(outputDir, { recursive: true });

async function testApp() {
  console.log(`[TEST] Opening ${url}...`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, // iPhone 14 size
  });
  const page = await context.newPage();

  // Collect console errors
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.message));

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(2000); // let React render

    // Screenshot home screen
    const homePath = join(outputDir, '01-home.png');
    await page.screenshot({ path: homePath, fullPage: false });
    console.log(`[TEST] Home screen → ${homePath}`);

    // Get visible text
    const homeText = await page.textContent('body');
    console.log(`[TEST] Home text: "${homeText?.trim().substring(0, 200)}"`);

    // Try to click Settings tab
    const settingsTab = await page.locator('text=Settings').first();
    if (await settingsTab.isVisible()) {
      await settingsTab.click();
      await page.waitForTimeout(1000);

      const settingsPath = join(outputDir, '02-settings.png');
      await page.screenshot({ path: settingsPath, fullPage: false });
      console.log(`[TEST] Settings screen → ${settingsPath}`);

      const settingsText = await page.textContent('body');
      console.log(`[TEST] Settings text: "${settingsText?.trim().substring(0, 200)}"`);
    } else {
      console.log('[TEST] Settings tab not found — checking for other nav');
    }

    // Try to navigate to login
    const loginLink = await page.locator('text=Sign In').first();
    if (await loginLink.isVisible().catch(() => false)) {
      await loginLink.click();
      await page.waitForTimeout(1000);

      const loginPath = join(outputDir, '03-login.png');
      await page.screenshot({ path: loginPath, fullPage: false });
      console.log(`[TEST] Login screen → ${loginPath}`);
    }

    // Report errors
    if (errors.length > 0) {
      console.log(`\n[TEST] Console errors found:`);
      for (const err of errors) {
        console.log(`  ❌ ${err.substring(0, 200)}`);
      }
    } else {
      console.log(`\n[TEST] No console errors!`);
    }

    console.log(`\n[TEST] Done. Screenshots saved to ${outputDir}`);

  } catch (err) {
    console.error(`[TEST] Failed: ${err.message}`);

    // Screenshot the error state
    const errorPath = join(outputDir, 'error.png');
    await page.screenshot({ path: errorPath, fullPage: true });
    console.log(`[TEST] Error state screenshot → ${errorPath}`);
  } finally {
    await browser.close();
  }
}

testApp();
