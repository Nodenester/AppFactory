import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { logActivity } from './heartbeat.js';
import { generatePrivacyPolicy } from './privacy-policy.js';

const DATA_DIR = process.env.DATA_DIR || process.cwd();

/**
 * Take store-quality screenshots at multiple device sizes.
 */
function takeStoreScreenshots(appDir, port = 8099) {
  const screenshotsDir = join(appDir, 'screenshots', 'store');
  if (!existsSync(screenshotsDir)) mkdirSync(screenshotsDir, { recursive: true });

  const devices = [
    { name: 'phone-5.5', width: 1242, height: 2208 },   // iPhone 8 Plus (5.5")
    { name: 'phone-6.5', width: 1284, height: 2778 },   // iPhone 14 Pro Max (6.5")
    { name: 'phone-6.7', width: 1290, height: 2796 },   // iPhone 15 Pro Max (6.7")
    { name: 'tablet-12.9', width: 2048, height: 2732 },  // iPad Pro 12.9"
  ];

  console.log(`Taking store screenshots for ${devices.length} device sizes...`);

  for (const device of devices) {
    try {
      const script = `
        const { chromium } = require('playwright');
        (async () => {
          const browser = await chromium.launch({ headless: true });
          const page = await browser.newPage({ viewport: { width: ${device.width}, height: ${device.height} } });
          await page.goto('http://localhost:${port}', { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForTimeout(2000);
          await page.screenshot({ path: '${screenshotsDir.replace(/\\/g, '/')}/${device.name}.png', fullPage: false });
          await browser.close();
        })();
      `;
      execSync(`node -e "${script.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`, {
        cwd: appDir,
        timeout: 60000,
        stdio: 'pipe'
      });
      console.log(`  Screenshot: ${device.name} (${device.width}x${device.height})`);
    } catch (err) {
      console.error(`  Failed screenshot for ${device.name}: ${err.message}`);
    }
  }

  return screenshotsDir;
}

/**
 * Generate ASO metadata (title, description, keywords) via Claude agent.
 */
function generateASOMetadata(appName, appDir) {
  const notesPath = join(appDir, 'NOTES.md');
  let appDescription = '';
  if (existsSync(notesPath)) {
    appDescription = readFileSync(notesPath, 'utf-8');
  }

  // Generate a basic metadata structure; Claude agent can enhance this
  const metadata = {
    title: appName,
    shortDescription: `${appName} - Your smart companion app`,
    fullDescription: appDescription || `${appName} helps you stay organized and productive.`,
    keywords: appName.toLowerCase().split(/(?=[A-Z])/).join(','),
    category: 'Productivity',
    contentRating: 'Everyone',
  };

  const metadataPath = join(appDir, 'store-metadata.json');
  writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
  console.log(`ASO metadata written to ${metadataPath}`);

  return metadata;
}

/**
 * Run EAS build for specified platform(s).
 */
function runEASBuild(appDir, platform = 'android') {
  console.log(`Running EAS build for platform: ${platform}...`);

  try {
    const result = execSync(`eas build --platform ${platform} --non-interactive --json`, {
      cwd: appDir,
      timeout: 600000, // 10 minutes for build to start
      stdio: 'pipe',
      encoding: 'utf-8'
    });

    try {
      const buildInfo = JSON.parse(result);
      return { success: true, buildId: buildInfo[0]?.id || 'unknown', raw: result };
    } catch {
      return { success: true, buildId: 'check-eas-dashboard', raw: result };
    }
  } catch (err) {
    console.error(`EAS build failed: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Run EAS submit for specified platform(s).
 */
function runEASSubmit(appDir, platform = 'android') {
  console.log(`Running EAS submit for platform: ${platform}...`);

  try {
    const result = execSync(`eas submit --platform ${platform} --non-interactive --json`, {
      cwd: appDir,
      timeout: 300000,
      stdio: 'pipe',
      encoding: 'utf-8'
    });

    try {
      const submitInfo = JSON.parse(result);
      return { success: true, submitId: submitInfo[0]?.id || 'unknown', raw: result };
    } catch {
      return { success: true, submitId: 'check-eas-dashboard', raw: result };
    }
  } catch (err) {
    console.error(`EAS submit failed: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Ship an app to the stores.
 * @param {string} appName - Name of the app (folder name under apps/)
 * @param {object} options - { platform: 'android'|'ios'|'all', port: 8099, skipScreenshots: false }
 */
export async function shipApp(appName, options = {}) {
  const { platform = 'android', port = 8099, skipScreenshots = false } = options;
  const appDir = resolve(join(DATA_DIR, 'apps', appName));

  if (!existsSync(appDir)) {
    console.error(`App not found: ${appDir}`);
    return { success: false, error: 'App directory not found' };
  }

  console.log(`\n=== Shipping ${appName} (platform: ${platform}) ===\n`);

  logActivity({ type: 'ship_start', app: appName, platform });

  const results = {
    success: true,
    app: appName,
    platform,
    screenshots: null,
    metadata: null,
    privacyPolicy: null,
    build: null,
    submit: null,
  };

  // Step 1: Store screenshots
  if (!skipScreenshots) {
    try {
      results.screenshots = takeStoreScreenshots(appDir, port);
      console.log('Screenshots: done\n');
    } catch (err) {
      console.error(`Screenshots failed: ${err.message}`);
      results.screenshots = { error: err.message };
    }
  }

  // Step 2: ASO metadata
  try {
    results.metadata = generateASOMetadata(appName, appDir);
    console.log('ASO metadata: done\n');
  } catch (err) {
    console.error(`ASO metadata failed: ${err.message}`);
    results.metadata = { error: err.message };
  }

  // Step 3: Privacy policy
  try {
    const notesPath = join(appDir, 'NOTES.md');
    let description = `${appName} app`;
    if (existsSync(notesPath)) {
      const notes = readFileSync(notesPath, 'utf-8');
      const firstLine = notes.split('\n').find(l => l.trim() && !l.startsWith('#'));
      if (firstLine) description = firstLine.trim();
    }

    generatePrivacyPolicy({
      name: appName,
      description,
      dataCollected: ['email', 'usage data', 'device info'],
      contactEmail: 'support@appfactory.dev'
    });
    results.privacyPolicy = join(appDir, 'privacy-policy.html');
    console.log('Privacy policy: done\n');
  } catch (err) {
    console.error(`Privacy policy failed: ${err.message}`);
    results.privacyPolicy = { error: err.message };
  }

  // Step 4: EAS build
  const platforms = platform === 'all' ? ['android', 'ios'] : [platform];

  for (const plat of platforms) {
    const buildResult = runEASBuild(appDir, plat);
    results.build = buildResult;

    if (!buildResult.success) {
      results.success = false;
      logActivity({ type: 'ship_build_failed', app: appName, platform: plat, error: buildResult.error });
      continue;
    }

    logActivity({ type: 'ship_build_success', app: appName, platform: plat, buildId: buildResult.buildId });

    // Step 5: EAS submit
    const submitResult = runEASSubmit(appDir, plat);
    results.submit = submitResult;

    if (!submitResult.success) {
      results.success = false;
      logActivity({ type: 'ship_submit_failed', app: appName, platform: plat, error: submitResult.error });
    } else {
      logActivity({ type: 'ship_submit_success', app: appName, platform: plat, submitId: submitResult.submitId });
    }
  }

  logActivity({
    type: 'ship_complete',
    app: appName,
    platform,
    success: results.success,
    buildId: results.build?.buildId,
    submitId: results.submit?.submitId
  });

  console.log(`\n=== Ship ${appName}: ${results.success ? 'SUCCESS' : 'FAILED'} ===\n`);
  return results;
}

// CLI entry point
const args = process.argv.slice(2);
if (args.length > 0) {
  const appName = args[0];
  const platformFlag = args.indexOf('--platform');
  const platform = platformFlag !== -1 && args[platformFlag + 1] ? args[platformFlag + 1] : 'android';

  shipApp(appName, { platform }).then(result => {
    if (!result.success) process.exit(1);
  });
}
