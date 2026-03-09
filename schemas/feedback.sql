-- Feedback board: user feature requests with voting
-- Used by: template/lib/useFeedback.ts
-- Screens: feedback tab, submit-feedback modal, feedback-detail modal

-- Feedback items
create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text default '',
  category text default 'feature' check (category in ('feature', 'bug', 'improvement')),
  status text default 'open' check (status in ('open', 'planned', 'in-progress', 'done')),
  vote_count int default 0,
  created_at timestamptz default now()
);

-- Votes (one per user per feedback item)
create table feedback_votes (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid references feedback(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (feedback_id, user_id)
);

-- Indexes
create index idx_feedback_vote_count on feedback(vote_count desc);
create index idx_feedback_status on feedback(status);
create index idx_feedback_votes_feedback on feedback_votes(feedback_id);

-- RLS
alter table feedback enable row level security;
alter table feedback_votes enable row level security;

-- Anyone authenticated can read feedback
create policy "read_feedback" on feedback
  for select using (auth.uid() is not null);

-- Users can insert their own feedback
create policy "insert_feedback" on feedback
  for insert with check (auth.uid() = user_id);

-- Users can update their own feedback
create policy "update_own_feedback" on feedback
  for update using (auth.uid() = user_id);

-- Anyone authenticated can read votes
create policy "read_votes" on feedback_votes
  for select using (auth.uid() is not null);

-- Users can insert their own votes
create policy "insert_vote" on feedback_votes
  for insert with check (auth.uid() = user_id);

-- Users can delete their own votes
create policy "delete_vote" on feedback_votes
  for delete using (auth.uid() = user_id);

-- Toggle vote RPC: insert or remove vote + update count
create or replace function toggle_vote(target_feedback_id uuid)
returns boolean as $$
declare
  existing uuid;
begin
  select id into existing from feedback_votes
    where feedback_id = target_feedback_id and user_id = auth.uid();

  if existing is not null then
    delete from feedback_votes where id = existing;
    update feedback set vote_count = vote_count - 1 where id = target_feedback_id;
    return false; -- unvoted
  else
    insert into feedback_votes (feedback_id, user_id)
      values (target_feedback_id, auth.uid());
    update feedback set vote_count = vote_count + 1 where id = target_feedback_id;
    return true; -- voted
  end if;
end;
$$ language plpgsql security definer;
