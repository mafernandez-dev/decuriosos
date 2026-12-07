drop policy if exists "Admins can delete community questions" on public.community_questions;
create policy "Admins can delete community questions"
on public.community_questions
for delete
to authenticated
using ((select public.is_site_admin()));