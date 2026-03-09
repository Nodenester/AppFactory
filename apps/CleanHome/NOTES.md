# CleanHome — Session Notes

## What It Does
Dead simple cleaning schedule app. Add rooms, add tasks with frequencies, see what's due today, tap to mark done. No subscriptions, no ads.

## Supabase Project
- **Ref:** `rgzouzuubmtuendihwto`
- **Region:** eu-central-1
- **Status:** ACTIVE_HEALTHY
- **Keys:** stored in `.env`

## Database Schema (`schemas/cleanhome.sql`)
- **rooms** — id, user_id, name, icon, created_at (RLS enabled)
- **tasks** — id, user_id, room_id (FK), title, frequency (daily/weekly/biweekly/monthly), last_done, next_due, created_at (RLS enabled)
- **mark_task_done(task_id)** — SQL function that sets last_done=now() and calculates next_due based on frequency

## Screens
| File | Description |
|------|-------------|
| `app/(tabs)/index.tsx` | **Today** — Landing page (unauthenticated) or task list with progress bar (authenticated). Overdue badges, tap to mark done. |
| `app/(tabs)/rooms.tsx` | **Rooms** — Room list with nested tasks. + button to add room. Per-room "+ Add task" link. Long-press to delete. |
| `app/(tabs)/settings.tsx` | **Settings** — Auth status, sign out button. |
| `app/add-room.tsx` | **Add Room modal** — Preset room buttons (Kitchen, Bathroom, etc.) or custom name. |
| `app/add-task.tsx` | **Add Task modal** — Task name input, frequency selector (daily/weekly/biweekly/monthly). |
| `app/login.tsx` | **Login modal** — Email/password sign in or sign up. |

## Key Files
- `lib/types.ts` — Room, Task, RoomWithTasks types; ROOM_ICONS, FREQUENCIES, DEFAULT_TASKS
- `lib/useRooms.ts` — Data hook: fetchRooms, addRoom, addTask, markDone (RPC), deleteTask, deleteRoom
- `lib/useAuth.ts` — Auth hook: session, signIn, signUp, signOut
- `lib/supabase.ts` — Client with graceful fallback when no env vars

## Design Decisions
- **One-time premium, NOT subscription** — This is the core differentiator vs competitors (Sweepy, Tody)
- **No account required for core features** — Address #1 pain point from competitor reviews
- **Frequency-based scheduling** — Auto-calculates next_due via SQL function, not cron
- **NativeWind className styling** — No StyleSheet.create anywhere
- **Blue accent (#2563eb)** — Clean, professional, not overwhelming

## Status
- [x] Idea documented
- [x] Supabase project created
- [x] Schema deployed (rooms, tasks, RLS, mark_task_done function)
- [x] All screens built (6 screens)
- [x] Visual test passed (4 tabs, 0 errors)
- [x] Auth flow tested (login → add room → add task → today view → settings) — 12/12 steps pass
- [ ] Premium features (custom icons, shared household, stats)
- [ ] RevenueCat integration
- [ ] App Store assets (icon, screenshots, description)
- [ ] EAS Build + Submit
- [ ] Shipped to Google Play
- [ ] Shipped to App Store

## Session Log

### Session 1 — 2026-02-25
**What was done:**
- Scanned 6 niches → "cleaning schedule" won (score 47, difficulty 3.6/10)
- Documented idea in `ideas/cleaning-schedule.md`
- Created SQL schema `schemas/cleanhome.sql`
- Created Supabase project via Management API
- Built all 6 screens with full UI
- Ran dev-loop test: 4 screenshots, all PASS, 0 errors

**What's next:**
- Add premium features or move to shipping
- EAS Build setup for store submission

### Session 2 — 2026-02-25 (continued)
**What was done:**
- Fixed bug: screens not refreshing after modal actions (added `useFocusEffect` to rooms + today screens)
- Built `src/test-auth.js` — reusable full auth flow test (Playwright)
- Created test user via Supabase Admin API (`test@cleanhome.app`)
- Ran auth test: 12/12 steps pass, 13 screenshots captured
- Full flow verified: login → empty state → add Kitchen room → add "Wipe counters" task → Today shows task with Overdue badge → Settings shows email

**Bug fixed:**
- `useRooms` hook creates separate state per screen. Add-room modal's insert updated its own hook, but rooms screen had stale data. Fixed by adding `useFocusEffect(refresh)` to both tabs.
