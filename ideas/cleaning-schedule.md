# App Idea: CleanHome

## Opportunity
- **Keywords:** cleaning schedule, cleaning schedule free, house cleaning schedule
- **Score:** 47 (top of scan)
- **Difficulty:** 3.6/10 (low — weak competition)
- **Traffic:** 3.4/10 (moderate — consistent demand)

## Why This Works
- Competitors average 282 days since last update — many are abandoned
- 26% negative reviews across the niche — users are unsatisfied
- All top apps are free but aggressively paywall basic features
- Users specifically complain about: forced subscriptions, premium locks on basic features, ads

## Competitor Weaknesses
- Sweepy (4.4★): users hate the subscription model, basic features locked behind premium
- Housy (3.3★): poor ratings, low quality
- Tody (4.7★): good but complex, users want something simpler
- FlyLady (4.7★): outdated feel, specific to one methodology

## Pain Points (from 270 reviews sampled)
- "tasks" (19x) — users struggle with task management
- "premium" (11x) — paywalled features frustrate users
- "pay" (10x) — users don't want subscriptions for a simple app
- "account" (12x) — forced account creation
- "subscription" (12x) — recurring payments for basic cleaning schedules

## Our Angle
**Dead simple, no-BS cleaning schedule. No account required. No subscription. No ads.**

Core features (free, forever):
1. Add rooms (Kitchen, Bathroom, Bedroom, etc.)
2. Add tasks per room with frequency (daily/weekly/biweekly/monthly)
3. See what's due today
4. Tap to mark done — auto-calculates next due date
5. Simple progress view (what % of home is clean)

Premium (one-time purchase, not subscription):
- Custom task icons
- Shared household (invite family members)
- Statistics / cleaning history

## Monetization
- Free app with all core features
- One-time $4.99 unlock for premium (NOT a subscription — this is the differentiator)

## Status
- [x] Idea documented
- [x] App created (Supabase project `rgzouzuubmtuendihwto`, eu-central-1)
- [x] Screens built (6 screens: Today, Rooms, Settings, Add Room, Add Task, Login)
- [x] Backend wired (rooms + tasks tables, RLS, mark_task_done function)
- [x] Visual test passed (4 tabs, 0 console errors)
- [x] Auth flow tested end-to-end (12/12 steps, login → add room → add task → today → settings)
- [ ] Premium features added
- [ ] Shipped to Google Play
- [ ] Shipped to App Store
