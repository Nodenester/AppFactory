# /dashboard — Cross-App Dashboard

Get a full report across ALL apps: analytics, feedback, revenue, reviews.

## What to do

1. **Run the dashboard script:**
   ```bash
   node src/dashboard.js
   ```
   This queries every app's Supabase project and outputs a markdown report.

2. **For a single app:**
   ```bash
   node src/dashboard.js --app CleanHome
   ```

3. **Review the report.** It includes:
   - **DAU (Daily Active Users)** — last 7 days per app
   - **Top screens** — most viewed screens
   - **7-day retention** — users who came back
   - **Feedback** — top voted items, status breakdown
   - **RevenueCat** — project overview
   - **Status** — from each app's NOTES.md

4. **If analytics_daily is empty**, run the aggregate function first:
   ```
   Run via Supabase Management API:
   SELECT aggregate_analytics_daily();
   ```
   This populates daily aggregates from raw events. Should be run daily (via agent or pg_cron).

5. **Take action based on the report:**
   - Low DAU? → Check if push notifications are set up, consider engagement features
   - High-voted feedback? → Prioritize building those features
   - Stale app (no events)? → Consider sunsetting or major update
   - Revenue growing? → Double down on that app

6. **Present findings to the user** in a clear summary with recommended actions.
