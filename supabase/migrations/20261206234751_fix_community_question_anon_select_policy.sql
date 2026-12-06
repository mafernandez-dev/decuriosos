drop policy if exists "Anyone can read approved community questions" on public.community_questions;
create policy "Anyone can read approved community questions"
on public.community_questions
for select
to anon, authenticated
using (status = 'approved');

drop policy if exists "Admins can read all community questions" on public.community_questions;
create policy "Admins can read all community questions"
on public.community_questions
for select
to authenticated
using ((select public.is_site_admin()));