# /status — Check Everything

Get a full overview of the AppFactory state.

## What to do

1. **List all ideas:**
   ```
   Read every file in ideas/ directory
   Show: name, score, status checklist progress
   ```

2. **List all apps:**
   ```
   Read every apps/<name>/app.json for the name
   Read every apps/<name>/NOTES.md for status
   Check if apps/<name>/.env exists (Supabase connected?)
   ```

3. **List recent scan results:**
   ```
   Read output/ for scan JSON files
   Show: date, seeds used, top opportunities found
   ```

4. **Present a summary table:**
   ```
   Ideas:  X documented, Y in progress, Z shipped
   Apps:   X created, Y with Supabase, Z tested
   Scans:  X completed
   ```

5. **Check analytics & feedback (if apps exist):**
   ```bash
   node src/dashboard.js
   ```
   Shows DAU, retention, top feedback, revenue across all apps.

6. **Recommend next action:**
   - If no ideas: suggest running /scan
   - If ideas but no apps: suggest /new-app on the highest-scored idea
   - If apps in progress: suggest /continue on the most advanced one
   - If apps tested: suggest shipping (EAS build)
   - If apps shipped: suggest /dashboard for metrics, /aso for store optimization
   - If high-voted feedback: suggest building those features next
