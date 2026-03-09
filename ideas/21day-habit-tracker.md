# 21 Day Habit Tracker

## Opportunity Analysis

**Keyword:** "21 days"
**Score:** 57/100
**Difficulty:** 3.7/10
**Traffic:** 3.6/10

## Market Position

- Google Play: 20 apps | App Store: 20 apps
- Monetization: 19 free, 21 paid, 0 IAP, 0 ads
- **Critical weakness**: Average 756 days since last update - competitors are abandoned

## User Pain Points (from 236 reviews, 27% negative)

1. **Technical issues** (primary):
   - "open" (13x) - apps won't open
   - "fix" (9x) - crashes/bugs
   - "phone" (8x) - compatibility issues
   - "click" (8x) - broken interactions

2. **Habit tracking issues**:
   - "habits" (10x) - tracking doesn't work properly

## Competitor Weaknesses

- **Abandoned apps**: Top apps haven't been updated in 2+ years
- **Poor UX**: Users struggle with basic interactions
- **No modern design**: Apps look dated
- **Broken functionality**: Many apps won't even open

## Proposed App: HabitForge

### What it does
A beautiful, modern 21-day habit tracker that makes building new habits feel rewarding through emotional design.

### Key Features

1. **Habit Management**
   - Add habits with name, emoji, and color
   - 21-day streak tracking with visual progress
   - Multiple habits supported

2. **Progress Visualization**
   - Animated progress circle per habit
   - Day-by-day completion grid (21 boxes)
   - Overall progress dashboard

3. **Gamification**
   - Streak counters with celebration animations
   - "Forge streak" milestone badges
   - Completion confetti

4. **Daily Reminders**
   - Local notifications for each habit
   - Scheduled reminder times
   - Smart reminder scheduling

### Database Schema

```sql
-- Habits table
create table habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  emoji text default '🎯',
  color text default '#3b82f6',
  reminder_time time,
  created_at timestamp with time zone default now(),
  unique(user_id, name)
);

-- Habit completions (day-by-day tracking)
create table habit_completions (
  id uuid default gen_random_uuid() primary key,
  habit_id uuid references habits(id) on delete cascade,
  completed_date date not null,
  completed_at timestamp with time zone default now(),
  unique(habit_id, completed_date)
);

-- Habit streaks (computed via view)
create view habit_streaks as
select
  h.id,
  h.name,
  h.emoji,
  h.color,
  count(hc.id) as total_days,
  count(case when hc.completed_date >= current_date - interval '20 days' then 1 end) as current_streak
from habits h
left join habit_completions hc on h.id = hc.habit_id
group by h.id, h.name, h.emoji, h.color;
```

### Monetization

- **Freemium**: Track up to 3 habits free
- **Premium one-time purchase** ($4.99): Unlimited habits + custom colors + reminder sounds

### Differentiation

1. **Emotional design**: Every interaction feels alive (staggered lists, scale presses, celebrations)
2. **Modern stack**: Built with latest Expo + NativeWind + Supabase
3. **Skeleton states**: Beautiful loading screens, not spinners
4. **Empty states**: Friendly onboarding, not blank screens
5. **Active development**: Regular updates, responsive to feedback

## Status Checklist

- [x] Opportunity discovered and scored
- [ ] Idea saved to ideas/
- [ ] App created with create-app.js
- [ ] Schema designed and implemented
- [ ] All screens built with emotional design
- [ ] Visual testing complete
- [ ] Ready to ship
