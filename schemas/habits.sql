-- HabitForge: 21-Day Habit Tracker Database Schema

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

-- Row Level Security
alter table habits enable row level security;
alter table habit_completions enable row level security;

-- Users only see their own habits
create policy "Users see own habits" on habits
  for all using (auth.uid() = user_id);

-- Users only see their own completions
create policy "Users see own completions" on habit_completions
  for all using (
    exists (
      select 1 from habits h
      where h.id = habit_completions.habit_id and h.user_id = auth.uid()
    )
  );

-- Users can insert habits for themselves
create policy "Users can insert habits" on habits
  for insert with check (auth.uid() = user_id);

-- Users can insert completions for their habits
create policy "Users can insert completions" on habit_completions
  for insert with check (
    exists (
      select 1 from habits h
      where h.id = habit_completions.habit_id and h.user_id = auth.uid()
    )
  );

-- Users can delete their own habits
create policy "Users can delete habits" on habits
  for delete using (auth.uid() = user_id);

-- Users can delete their own completions
create policy "Users can delete completions" on habit_completions
  for delete using (
    exists (
      select 1 from habits h
      where h.id = habit_completions.habit_id and h.user_id = auth.uid()
    )
  );

-- Views for easier queries
create view habit_streaks as
select
  h.id,
  h.user_id,
  h.name,
  h.emoji,
  h.color,
  h.reminder_time,
  count(hc.id) as total_days,
  count(case when hc.completed_date >= current_date - interval '20 days' then 1 end) as current_streak
from habits h
left join habit_completions hc on h.id = hc.habit_id
group by h.id, h.user_id, h.name, h.emoji, h.color, h.reminder_time;

-- Function to get habit with completions
create function get_habit_with_completions(p_habit_id uuid)
returns table (
  id uuid,
  name text,
  emoji text,
  color text,
  reminder_time time,
  created_at timestamp with time zone,
  current_streak integer,
  total_days integer,
  completions date[]
) language sql as $$
select
  h.id,
  h.name,
  h.emoji,
  h.color,
  h.reminder_time,
  h.created_at,
  count(case when hc.completed_date >= current_date - interval '20 days' then 1 end) as current_streak,
  count(hc.id) as total_days,
  array_agg(hc.completed_date order by hc.completed_date) as completions
from habits h
left join habit_completions hc on h.id = hc.habit_id
where h.id = p_habit_id and h.user_id = auth.uid()
group by h.id, h.name, h.emoji, h.color, h.reminder_time, h.created_at;
$$ security definer;

-- Function to toggle completion
create function toggle_habit_completion(p_habit_id uuid, p_date date)
returns boolean language plpgsql as $$
declare
  v_count integer;
begin
  delete from habit_completions
  where habit_id = p_habit_id and completed_date = p_date;

  if not found then
    insert into habit_completions (habit_id, completed_date)
    values (p_habit_id, p_date);
    return true;
  end if;

  return false;
end;
$$ security definer;

-- Grant access
grant usage on schema public to anon, authenticated;
grant select on habit_streaks to anon, authenticated;
grant execute on function get_habit_with_completions to authenticated;
grant execute on function toggle_habit_completion to authenticated;
