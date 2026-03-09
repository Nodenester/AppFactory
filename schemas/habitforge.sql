-- HabitForge App Schema

-- Habits table
create table habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  emoji text not null default '🎯',
  color text not null default '#3b82f6',
  reminder_enabled boolean default false,
  reminder_time text, -- Format: "HH:MM" in 24-hour format
  created_at timestamp with time zone default now()
);

-- Enable Row Level Security
alter table habits enable row level security;

-- Users can only see their own habits
create policy "Users can view own habits" on habits
  for select using (auth.uid() = user_id);

create policy "Users can insert own habits" on habits
  for insert with check (auth.uid() = user_id);

create policy "Users can update own habits" on habits
  for update using (auth.uid() = user_id);

create policy "Users can delete own habits" on habits
  for delete using (auth.uid() = user_id);

-- Habit completions table
create table habit_completions (
  id uuid default gen_random_uuid() primary key,
  habit_id uuid references habits(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  completed_at timestamp with time zone default now()
);

-- Index for faster queries
create index idx_habit_completions_habit_id on habit_completions(habit_id);
create index idx_habit_completions_user_id on habit_completions(user_id);
create index idx_habit_completions_completed_at on habit_completions(completed_at desc);

-- Enable Row Level Security
alter table habit_completions enable row level security;

-- Users can only see their own completions
create policy "Users can view own completions" on habit_completions
  for select using (auth.uid() = user_id);

create policy "Users can insert own completions" on habit_completions
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own completions" on habit_completions
  for delete using (auth.uid() = user_id);

-- Function to get daily stats
create function get_daily_stats(user_id uuid, date date)
returns table (
  total_habits bigint,
  completed_habits bigint,
  completion_rate numeric
)
as $$
begin
  return query
  select
    count(*)::bigint as total_habits,
    count(completed.id)::bigint as completed_habits,
    round(
      (count(completed.id)::numeric / nullif(count(*), 0)) * 100,
      2
    ) as completion_rate
  from habits h
  left join habit_completions completed
    on h.id = completed.habit_id
    and date(completed.completed_at) = date
    and completed.user_id = get_daily_stats.user_id
  where h.user_id = get_daily_stats.user_id;
end;
$$ language plpgsql;

-- Function to get habit streak
create function get_habit_streak(habit_id uuid)
returns bigint
as $$
declare
  streak bigint := 0;
  current_date date;
  last_completion_date date;
  has_today_completion boolean := false;
begin
  -- Get the most recent completion
  select date(completed_at) into last_completion_date
  from habit_completions
  where habit_id = get_habit_streak.habit_id
  order by completed_at desc
  limit 1;

  if last_completion_date is null then
    return 0;
  end if;

  -- Check if completed today
  if last_completion_date = current_date then
    has_today_completion := true;
  end if;

  current_date := last_completion_date;

  -- Count consecutive days
  while true loop
    -- Check if there's a completion on current_date
    if exists (
      select 1 from habit_completions
      where habit_id = get_habit_streak.habit_id
        and date(completed_at) = current_date
    ) then
      streak := streak + 1;
      current_date := current_date - interval '1 day';
    else
      exit;
    end if;
  end loop;

  -- If not completed today, streak is still valid
  -- (it means yesterday was completed)
  return streak;
end;
$$ language plpgsql;

-- Function to get longest streak for a habit
create function get_longest_streak(habit_id uuid)
returns bigint
as $$
declare
  longest_streak bigint := 0;
  current_streak bigint := 0;
  prev_date date;
  curr_date date;
  completion_cursor refcursor;
  completion_record record;
begin
  open completion_cursor for
    select distinct date(completed_at) as completion_date
    from habit_completions
    where habit_id = get_longest_streak.habit_id
    order by completion_date asc;

  prev_date := null;

  loop
    fetch completion_cursor into completion_record;
    exit when not found;

    curr_date := completion_record.completion_date;

    if prev_date is null then
      current_streak := 1;
    elsif curr_date = prev_date + interval '1 day' then
      current_streak := current_streak + 1;
    else
      current_streak := 1;
    end if;

    if current_streak > longest_streak then
      longest_streak := current_streak;
    end if;

    prev_date := curr_date;
  end loop;

  close completion_cursor;
  return longest_streak;
end;
$$ language plpgsql;
