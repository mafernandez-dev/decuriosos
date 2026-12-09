alter table public.community_questions drop constraint if exists community_questions_status_check;
alter table public.community_questions add constraint community_questions_status_check
  check (status in ('pending','approved','rejected','done'));