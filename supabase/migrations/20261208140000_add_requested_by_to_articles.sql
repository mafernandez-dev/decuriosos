alter table public.articles
  add column if not exists requested_by text
  check (requested_by is null or char_length(btrim(requested_by)) between 1 and 60);

comment on column public.articles.requested_by is
  'Nombre visible de quien solicito el articulo mediante un apoyo en Ko-fi.';