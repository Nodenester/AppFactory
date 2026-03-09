-- Push notification tokens
-- Used by: template/lib/usePushNotifications.ts
-- Agent access: query tokens via service_role key, send via Expo Push API

create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  token text not null,
  platform text default 'unknown' check (platform in ('ios', 'android', 'web', 'unknown')),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, token)
);

-- Index
create index idx_push_tokens_user on push_tokens(user_id);

-- RLS
alter table push_tokens enable row level security;

-- Users can manage their own tokens
create policy "own_tokens" on push_tokens
  for all using (auth.uid() = user_id);
