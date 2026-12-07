drop policy if exists "Admins can read article covers" on storage.objects;
create policy "Admins can read article covers"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'article-covers'
  and (select public.is_site_admin())
);

drop policy if exists "Admins can delete article covers" on storage.objects;
create policy "Admins can delete article covers"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'article-covers'
  and (select public.is_site_admin())
);