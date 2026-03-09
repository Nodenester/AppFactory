-- AI Credits: track token usage per user for AI-powered features
create table if not exists ai_credits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  credits_remaining integer default 50 not null,
  credits_used integer default 0 not null,
  plan text default 'free' check (plan in ('free', 'premium', 'unlimited')),
  last_reset_at timestamp with time zone default now(),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Usage log for audit trail
create table if not exists ai_usage_log (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  tokens_used integer not null,
  feature text not null,
  model text,
  created_at timestamp with time zone default now()
);

-- RLS
alter table ai_credits enable row level security;
alter table ai_usage_log enable row level security;

create policy "Users see own credits" on ai_credits
  for all using (auth.uid() = user_id);

create policy "Users see own usage" on ai_usage_log
  for all using (auth.uid() = user_id);

-- Function to consume credits
create or replace function consume_ai_credits(p_user_id uuid, p_tokens integer, p_feature text, p_model text default null)
returns boolean as $$
declare
  v_remaining integer;
begin
  select credits_remaining into v_remaining from ai_credits where user_id = p_user_id;

  if v_remaining is null then
    -- Create default credits for new user
    insert into ai_credits (user_id) values (p_user_id);
    v_remaining := 50;
  end if;

  if v_remaining < p_tokens then
    return false;
  end if;

  update ai_credits
  set credits_remaining = credits_remaining - p_tokens,
      credits_used = credits_used + p_tokens,
      updated_at = now()
  where user_id = p_user_id;

  insert into ai_usage_log (user_id, tokens_used, feature, model)
  values (p_user_id, p_tokens, p_feature, p_model);

  return true;
end;
$$ language plpgsql security definer;

-- Index for fast lookups
create index if not exists idx_ai_credits_user on ai_credits(user_id);
create index if not exists idx_ai_usage_user on ai_usage_log(user_id);
