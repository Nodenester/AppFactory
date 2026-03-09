# /dev — Build-Test Loop

Run the recursive build-test loop on an app.

## What to do

1. **Identify the app.** Check `apps/` directory for existing apps, or ask which one.

2. **Start the dev server** (if not running):
   ```bash
   cd apps/<AppName> && npx expo start --web --port 8099
   ```

3. **Run the test loop:**
   ```bash
   node src/dev.js apps/<AppName>
   ```

4. **Read the screenshots** from `apps/<AppName>/screenshots/`:
   - Read each .png file to see the current state
   - Read `results.json` for test pass/fail and errors

5. **Fix any issues** found in screenshots or errors.

6. **Repeat steps 3-5** until:
   - All screens render correctly
   - No console errors
   - UI looks clean and functional
   - All features work

## The Loop

```
EDIT CODE → TEST → READ SCREENSHOTS → FIX → TEST → READ → FIX → ...
```

Keep going until it's right. Every iteration:
1. Make your code changes
2. Run `node src/dev.js apps/<AppName>`
3. Read the screenshots (use Read tool on the .png files)
4. If something's wrong, fix it and go to step 2
5. If everything looks good, you're done

## What to Check in Screenshots
- Text is visible and readable
- Layout is centered/aligned properly
- Buttons are tappable (not too small)
- Tab bar shows at the bottom
- No error messages displayed
- Data from Supabase loads (if connected)
- Empty states look good (when no data yet)
