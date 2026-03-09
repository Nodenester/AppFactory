-- CleanHome schema: simple cleaning schedule app

-- Rooms in the house
create table rooms (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text default '🏠',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- Cleaning tasks per room
create table tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  room_id uuid references rooms(id) on delete cascade not null,
  title text not null,
  frequency text not null default 'weekly' check (frequency in ('daily', 'weekly', 'biweekly', 'monthly')),
  last_done timestamptz,
  next_due timestamptz default now(),
  created_at timestamptz default now()
);

-- Row Level Security
alter table rooms enable row level security;
alter table tasks enable row level security;

create policy "own_rooms" on rooms for all using (auth.uid() = user_id);
create policy "own_tasks" on tasks for all using (auth.uid() = user_id);

-- When a task is marked done, calculate next_due
create or replace function mark_task_done(task_id uuid)
returns void as $$
  update tasks set
    last_done = now(),
    next_due = case frequency
      when 'daily' then now() + interval '1 day'
      when 'weekly' then now() + interval '7 days'
      when 'biweekly' then now() + interval '14 days'
      when 'monthly' then now() + interval '30 days'
    end
  where id = task_id and user_id = auth.uid();
$$ language sql security definer;
