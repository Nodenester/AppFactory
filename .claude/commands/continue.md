# /continue — Continue Work on an Existing App

Pick up where someone left off on an existing app.

## What to do

1. **Survey what exists:**
   ```
   List apps/ directory to see all apps
   For each app, read:
     - apps/<name>/NOTES.md (if exists) — decisions, progress, what's next
     - apps/<name>/app.json — app name/config
     - apps/<name>/.env — check if Supabase is connected
     - apps/<name>/app/(tabs)/_layout.tsx — what screens exist
   ```

2. **Understand the app's purpose.** Check:
   - `ideas/<name>.md` — original concept and checklist
   - `schemas/<name>.sql` — database structure
   - The app's screens in `apps/<name>/app/`

3. **Run the current state:**
   ```bash
   cd apps/<name> && npx expo start --web --port 8099
   node src/dev.js apps/<name>
   ```
   Read screenshots to see where things are.

4. **Check the idea file checklist** (`ideas/<name>.md`) for next steps:
   - [ ] Screens built
   - [ ] Backend wired
   - [ ] Tested
   - [ ] Shipped

5. **Do the work.** Pick up from wherever it was left off.

6. **Update NOTES.md** in the app directory with what you did and what's next.

## App-Level NOTES.md Template

Every app should have `apps/<name>/NOTES.md`:
```markdown
# <App Name>

## What This App Does
<One sentence>

## Key Decisions
- <Why we chose this approach>
- <Any trade-offs made>

## Database Tables
- <table>: <purpose>

## Screens
- Home: <what it shows>
- Tab2: <what it shows>
- Settings: auth + sign out

## Current Status
<What's done, what's next>

## Session Log
### <Date>
- <What was done>
- <What's next>
```
