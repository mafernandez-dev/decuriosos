alter table public.articles
  add column if not exists cover_image_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'article-covers',
  'article-covers',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp','image/avif','image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload article covers" on storage.objects;
create policy "Admins can upload article covers"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'article-covers'
  and (select public.is_site_admin())
);