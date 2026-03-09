-- Schema for a cleaning schedule app
-- Run via: node src/create-app.js CleanHome --schema schemas/example-cleaning-app.sql

-- Rooms
create table rooms (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text default '🏠',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Cleaning tasks
create table tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  room_id uuid references rooms(id) on delete cascade,
  title text not null,
  frequency text default 'weekly' check (frequency in ('daily', 'weekly', 'biweekly', 'monthly')),
  last_done timestamptz,
  next_due timestamptz,
  created_at timestamptz default now()
);

-- Completion log
create table completions (
  id uuid default gen_random_uuid() primary key,
  task_id uuid references tasks(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  completed_at timestamptz default now()
);

-- RLS: users only see their own data
alter table rooms enable row level security;
alter table tasks enable row level security;
alter table completions enable row level security;

create policy "own_rooms" on rooms for all using (auth.uid() = user_id);
create policy "own_tasks" on tasks for all using (auth.uid() = user_id);
create policy "own_completions" on completions for all using (auth.uid() = user_id);

-- Auto-calculate next_due when a task is completed
create or replace function update_next_due() returns trigger as $$
begin
  update tasks set
    last_done = NEW.completed_at,
    next_due = case (select frequency from tasks where id = NEW.task_id)
      when 'daily' then NEW.completed_at + interval '1 day'
      when 'weekly' then NEW.completed_at + interval '7 days'
      when 'biweekly' then NEW.completed_at + interval '14 days'
      when 'monthly' then NEW.completed_at + interval '30 days'
    end
  where id = NEW.task_id;
  return NEW;
end;
$$ language plpgsql;

create trigger on_completion after insert on completions
  for each row execute function update_next_due();
