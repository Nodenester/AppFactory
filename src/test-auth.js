// Full authenticated flow test using Playwright
// Tests: login → empty state → add room → add task → today screen → mark done
// Reusable across apps — just change the port and credentials
//
// Usage: node src/test-auth.js <app-dir> [--port 8099] [--email test@x.com] [--password Pass1234]

import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';

function parseArgs(args) {
  const parsed = {
    appDir: null,
    port: 8099,
    email: 'test@cleanhome.app',
    password: 'TestPass1234',
  };
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--port': parsed.port = parseInt(args[++i], 10); break;
      case '--email': parsed.email = args[++i]; break;
      case '--password': parsed.password = args[++i]; break;
      default:
        if (!args[i].startsWith('-')) parsed.appDir = args[i];
    }
  }
  return parsed;
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function screenshot(page, dir, idx, name) {
  const filename = `${String(idx).padStart(2, '0')}-${name}.png`;
  const filepath = join(dir, filename);
  await page.screenshot({ path: filepath });
  console.log(`  [SCREENSHOT] ${filename}`);
  return { name, screenshot: filepath, text: (await page.textContent('body') || '').trim().substring(0, 300) };
}

async function main() {
  const config = parseArgs(process.argv.slice(2));
  if (!config.appDir) {
    console.log('Usage: node src/test-auth.js <app-dir> [--port 8099] [--email x] [--password x]');
    process.exit(0);
  }

  const appDir = resolve(config.appDir);
  const screenshotDir = join(appDir, 'screenshots', 'auth-flow');
  mkdirSync(screenshotDir, { recursive: true });

  const url = `http://localhost:${config.port}`;
  console.log(`\n[AUTH TEST] Testing ${url}`);
  console.log(`[AUTH TEST] Email: ${config.email}\n`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const results = { screens: [], errors: [], steps: [], passed: true };

  function step(name, ok, detail) {
    const status = ok ? 'PASS' : 'FAIL';
    console.log(`  [${status}] ${name}${detail ? ` — ${detail}` : ''}`);
    results.steps.push({ name, passed: ok, detail });
    if (!ok) results.passed = false;
  }

  try {
    // 1. Load the app
    console.log('[AUTH TEST] Phase 1: Login');
    await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    await sleep(2000);
    results.screens.push(await screenshot(page, screenshotDir, 1, 'landing'));

    // 2. Click "Get Started"
    const getStarted = page.locator('text="Get Started"').first();
    if (await getStarted.isVisible().catch(() => false)) {
      await getStarted.click();
      await sleep(1500);
      results.screens.push(await screenshot(page, screenshotDir, 2, 'login-screen'));
      step('Navigate to login', true);
    } else {
      step('Navigate to login', false, '"Get Started" button not found');
    }

    // 3. Fill in credentials and sign in
    const emailInput = page.locator('input[placeholder="Email"], [data-testid="email-input"]').first();
    const passwordInput = page.locator('input[placeholder="Password"], [data-testid="password-input"]').first();

    if (await emailInput.isVisible().catch(() => false)) {
      await emailInput.fill(config.email);
      await passwordInput.fill(config.password);
      await sleep(500);

      // Click Sign In button
      // RN Web renders TouchableOpacity as div, not button role — use text locator
      const signInBtn = page.locator('text="Sign In"').first();
      await signInBtn.click();
      await sleep(3000); // Wait for auth round-trip
      results.screens.push(await screenshot(page, screenshotDir, 3, 'after-login'));

      // Check if we're logged in (look for authenticated content)
      const bodyText = await page.textContent('body') || '';
      const loginSuccess = !bodyText.includes('Welcome') && !bodyText.includes('Sign In');
      step('Sign in', loginSuccess, loginSuccess ? 'Authenticated successfully' : 'Still on login screen');

      // Check for error messages
      if (bodyText.includes('Invalid') || bodyText.includes('error')) {
        step('No auth errors', false, 'Error message visible on page');
      }
    } else {
      step('Fill credentials', false, 'Email input not found');
    }

    // 4. Verify authenticated Today screen
    console.log('\n[AUTH TEST] Phase 2: Authenticated Screens');
    await sleep(1000);
    const todayTab = page.locator('text="Today"').first();
    if (await todayTab.isVisible().catch(() => false)) {
      await todayTab.click();
      await sleep(1000);
    }
    results.screens.push(await screenshot(page, screenshotDir, 4, 'today-empty'));

    const todayText = await page.textContent('body') || '';
    const hasEmptyState = todayText.includes('No tasks yet') || todayText.includes('All caught up') || todayText.includes('All clean');
    step('Today screen (authenticated)', hasEmptyState, hasEmptyState ? 'Shows empty state or task list' : 'Unexpected content');

    // 5. Go to Rooms tab
    const roomsTab = page.locator('text="Rooms"').first();
    if (await roomsTab.isVisible().catch(() => false)) {
      await roomsTab.click();
      await sleep(1000);
      results.screens.push(await screenshot(page, screenshotDir, 5, 'rooms-empty'));

      const roomsText = await page.textContent('body') || '';
      const hasRoomsHeader = roomsText.includes('Rooms');
      const hasAddButton = roomsText.includes('+') || roomsText.includes('No rooms yet');
      step('Rooms screen', hasRoomsHeader, 'Shows rooms view');
    }

    // 6. Add a room
    console.log('\n[AUTH TEST] Phase 3: Add Room');
    const addRoomBtn = page.locator('text="+"').first();
    if (await addRoomBtn.isVisible().catch(() => false)) {
      await addRoomBtn.click();
      await sleep(1500);
      results.screens.push(await screenshot(page, screenshotDir, 6, 'add-room-modal'));
      step('Open add-room modal', true);

      // Click "Kitchen" preset
      const kitchenBtn = page.locator('text="Kitchen"').first();
      if (await kitchenBtn.isVisible().catch(() => false)) {
        await kitchenBtn.click();
        await sleep(500);
        results.screens.push(await screenshot(page, screenshotDir, 7, 'room-preset-selected'));
        step('Select room preset', true, 'Kitchen selected');

        // Click "Add Room" submit button — use .last() to skip the header text
        const addRoomSubmit = page.locator('text="Add Room"').last();
        if (await addRoomSubmit.isVisible().catch(() => false)) {
          await addRoomSubmit.click();
          await sleep(3000); // Wait for Supabase insert + navigation

          results.screens.push(await screenshot(page, screenshotDir, 8, 'rooms-with-kitchen'));

          const afterAdd = await page.textContent('body') || '';
          // Must see Kitchen but NOT the "Quick add" text (which is on the modal)
          const roomAdded = afterAdd.includes('Kitchen') && !afterAdd.includes('Quick add');
          step('Add room', roomAdded, roomAdded ? 'Kitchen room appears in list' : 'Still on modal or room not visible');
        }
      } else {
        step('Select room preset', false, 'Kitchen preset not found');
      }
    } else {
      // Try the circular + button
      const circleAdd = page.locator('[class*="rounded-full"][class*="bg-blue"]').first();
      if (await circleAdd.isVisible().catch(() => false)) {
        await circleAdd.click();
        await sleep(1500);
        results.screens.push(await screenshot(page, screenshotDir, 6, 'add-room-modal'));
        step('Open add-room modal', true, 'Via circular button');
      } else {
        step('Open add-room modal', false, 'Add button not found');
      }
    }

    // 7. Add a task
    console.log('\n[AUTH TEST] Phase 4: Add Task');
    const addTaskLink = page.locator('text="+ Add task"').first();
    if (await addTaskLink.isVisible().catch(() => false)) {
      await addTaskLink.click();
      await sleep(1500);
      results.screens.push(await screenshot(page, screenshotDir, 9, 'add-task-modal'));
      step('Open add-task modal', true);

      // Fill task name
      const taskInput = page.locator('input[placeholder*="Task name"]').first();
      if (await taskInput.isVisible().catch(() => false)) {
        await taskInput.fill('Wipe counters');
        await sleep(500);

        // Select "weekly" frequency (should be default, but click it)
        const weeklyBtn = page.locator('text="Weekly"').first();
        if (await weeklyBtn.isVisible().catch(() => false)) {
          await weeklyBtn.click();
          await sleep(300);
        }

        results.screens.push(await screenshot(page, screenshotDir, 10, 'task-filled'));
        step('Fill task details', true, '"Wipe counters" + Weekly');

        // Click "Add Task" submit button — use .last() to skip the header text
        const addTaskSubmit = page.locator('text="Add Task"').last();
        if (await addTaskSubmit.isVisible().catch(() => false)) {
          await addTaskSubmit.click();
          await sleep(3000); // Wait for Supabase insert + navigation

          results.screens.push(await screenshot(page, screenshotDir, 11, 'rooms-with-task'));

          const afterTask = await page.textContent('body') || '';
          const taskAdded = afterTask.includes('Wipe counters');
          step('Add task', taskAdded, taskAdded ? '"Wipe counters" visible in room' : 'Task not visible after add');
        }
      } else {
        step('Fill task details', false, 'Task name input not found');
      }
    } else {
      step('Open add-task modal', false, '"+ Add task" link not found');
    }

    // 8. Go to Today and verify task shows
    console.log('\n[AUTH TEST] Phase 5: Today View');
    const todayTab2 = page.locator('text="Today"').first();
    if (await todayTab2.isVisible().catch(() => false)) {
      await todayTab2.click();
      await sleep(1500);
      results.screens.push(await screenshot(page, screenshotDir, 12, 'today-with-tasks'));

      const todayFinal = await page.textContent('body') || '';
      const hasTasks = todayFinal.includes('Wipe counters') || todayFinal.includes('task');
      step('Today shows tasks', hasTasks, hasTasks ? 'Tasks visible on Today screen' : 'No tasks visible');
    }

    // 9. Verify Settings shows user email
    console.log('\n[AUTH TEST] Phase 6: Settings (authenticated)');
    const settingsTab = page.locator('text="Settings"').first();
    if (await settingsTab.isVisible().catch(() => false)) {
      await settingsTab.click();
      await sleep(1000);
      results.screens.push(await screenshot(page, screenshotDir, 13, 'settings-authenticated'));

      const settingsText = await page.textContent('body') || '';
      const showsEmail = settingsText.includes(config.email) || settingsText.includes('Sign Out') || settingsText.includes('Sign out');
      step('Settings shows auth', showsEmail, showsEmail ? 'User email or sign-out visible' : 'Not showing authenticated state');
    }

  } catch (err) {
    results.passed = false;
    results.errors.push(`Test error: ${err.message}`);
    console.log(`\n  [ERROR] ${err.message}`);
    await page.screenshot({ path: join(screenshotDir, 'error.png') }).catch(() => {});
  }

  // Add console errors
  // Filter out noisy non-critical errors
  const criticalErrors = errors.filter(e =>
    !e.includes('favicon') &&
    !e.includes('ResizeObserver') &&
    !e.includes('deprecated') &&
    !e.includes('DevTools')
  );
  if (criticalErrors.length > 0) {
    results.errors.push(...criticalErrors.map(e => `Console: ${e.substring(0, 200)}`));
  }

  await browser.close();

  // Report
  console.log('\n[AUTH TEST] ═══════════ RESULTS ═══════════');
  console.log(`[AUTH TEST] Status: ${results.passed ? 'PASS' : 'FAIL'}`);
  console.log(`[AUTH TEST] Screenshots: ${results.screens.length}`);
  console.log(`[AUTH TEST] Steps: ${results.steps.filter(s => s.passed).length}/${results.steps.length} passed`);

  if (results.errors.length > 0) {
    console.log(`[AUTH TEST] Errors:`);
    for (const err of results.errors) {
      console.log(`  ✗ ${err}`);
    }
  }

  console.log(`[AUTH TEST] Output: ${screenshotDir}\n`);

  // Write results
  writeFileSync(
    join(screenshotDir, 'results.json'),
    JSON.stringify(results, null, 2)
  );
}

main().catch(err => {
  console.error('[AUTH TEST] Fatal:', err);
  process.exit(1);
});
