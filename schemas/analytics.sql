-- Analytics: event tracking + daily aggregates
-- Used by: template/lib/useAnalytics.ts
-- Agent access: query analytics_daily via service_role key

-- Raw events (every track() call)
create table analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event text not null,
  screen text,
  data jsonb default '{}',
  session_id uuid,
  created_at timestamptz default now()
);

-- Daily aggregates (populated by aggregate function)
create table analytics_daily (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  event text not null,
  count int default 0,
  unique_users int default 0,
  constraint analytics_daily_date_event unique (date, event)
);

-- Indexes
create index idx_analytics_events_created on analytics_events(created_at);
create index idx_analytics_events_event on analytics_events(event);
create index idx_analytics_events_session on analytics_events(session_id);
create index idx_analytics_daily_date on analytics_daily(date);

-- RLS
alter table analytics_events enable row level security;
alter table analytics_daily enable row level security;

-- Users can insert events (even anonymous via user_id = null)
create policy "insert_events" on analytics_events
  for insert with check (auth.uid() = user_id or user_id is null);

-- Users can read their own events
create policy "read_own_events" on analytics_events
  for select using (auth.uid() = user_id);

-- Daily aggregates: no user-facing policy (agents query via service_role key)

-- Aggregate function: call daily via agent or pg_cron
create or replace function aggregate_analytics_daily(target_date date default current_date - 1)
returns void as $$
  insert into analytics_daily (date, event, count, unique_users)
  select
    target_date,
    event,
    count(*),
    count(distinct user_id)
  from analytics_events
  where created_at >= target_date
    and created_at < target_date + interval '1 day'
  group by event
  on conflict (date, event)
  do update set
    count = excluded.count,
    unique_users = excluded.unique_users;
$$ language sql security definer;
