create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.community_questions (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(btrim(text)) between 1 and 140),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  votes integer not null default 0 check (votes >= 0),
  created_at timestamptz not null default now()
);

create index if not exists community_questions_status_created_idx
  on public.community_questions (status, created_at desc);
create index if not exists community_questions_approved_ranking_idx
  on public.community_questions (votes desc, created_at desc)
  where status = 'approved';

alter table public.community_questions enable row level security;
grant select on public.community_questions to anon, authenticated;
grant insert (text) on public.community_questions to anon, authenticated;
grant update on public.community_questions to authenticated;

drop policy if exists "Anyone can read approved community questions" on public.community_questions;
create policy "Anyone can read approved community questions"
  on public.community_questions for select
  to anon, authenticated
  using (status = 'approved' or (select public.is_site_admin()));

drop policy if exists "Visitors can submit pending community questions" on public.community_questions;
create policy "Visitors can submit pending community questions"
  on public.community_questions for insert
  to anon, authenticated
  with check (status = 'pending' and votes = 0 and char_length(btrim(text)) between 1 and 140);

drop policy if exists "Admins can moderate community questions" on public.community_questions;
create policy "Admins can moderate community questions"
  on public.community_questions for update
  to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create table if not exists public.community_question_votes (
  question_id uuid not null references public.community_questions(id) on delete cascade,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (question_id, voter_id)
);

alter table public.community_question_votes enable row level security;
grant insert (question_id, voter_id), delete on public.community_question_votes to anon, authenticated;

drop policy if exists "Visitors can vote on approved questions" on public.community_question_votes;
create policy "Visitors can vote on approved questions"
  on public.community_question_votes for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.community_questions q
      where q.id = question_id and q.status = 'approved'
    )
  );

drop policy if exists "Visitors can remove a vote from an approved question" on public.community_question_votes;
create policy "Visitors can remove a vote from an approved question"
  on public.community_question_votes for delete
  to anon, authenticated
  using (
    exists (
      select 1 from public.community_questions q
      where q.id = question_id and q.status = 'approved'
    )
  );

create or replace function private.sync_community_question_vote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' then
    update public.community_questions
      set votes = votes + 1
      where id = new.question_id and status = 'approved';
    if not found then
      raise exception 'Question is not open for voting';
    end if;
    return new;
  end if;

  update public.community_questions
    set votes = greatest(0, votes - 1)
    where id = old.question_id;
  return old;
end;
$function$;

revoke all on function private.sync_community_question_vote_count() from public, anon, authenticated;
drop trigger if exists community_question_vote_count on public.community_question_votes;
create trigger community_question_vote_count
  after insert or delete on public.community_question_votes
  for each row execute function private.sync_community_question_vote_count();

