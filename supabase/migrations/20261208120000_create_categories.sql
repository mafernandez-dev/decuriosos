create table if not exists public.categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label_es text not null check (char_length(btrim(label_es)) between 1 and 40),
  label_en text not null check (char_length(btrim(label_en)) between 1 and 40),
  color text not null default '#6D28D9' check (color ~* '^#[0-9a-f]{6}$'),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

drop policy if exists "Anyone can read categories" on public.categories;
create policy "Anyone can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can create categories" on public.categories;
create policy "Admins can create categories"
  on public.categories for insert
  to authenticated
  with check ((select public.is_site_admin()));

drop policy if exists "Admins can edit categories" on public.categories;
create policy "Admins can edit categories"
  on public.categories for update
  to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

drop policy if exists "Admins can delete unused categories" on public.categories;
create policy "Admins can delete unused categories"
  on public.categories for delete
  to authenticated
  using (
    (select public.is_site_admin())
    and not exists (select 1 from public.articles a where a.category = slug)
  );

insert into public.categories (slug, label_es, label_en, color) values
  ('historia', 'Historia', 'History', '#5B21B6'),
  ('animales', 'Animales', 'Animals', '#BE185D'),
  ('espacio',  'Espacio',  'Space',   '#0E7490'),
  ('musica',   'Música',   'Music',   '#B45309'),
  ('internet', 'Internet', 'Internet','#15803D')
on conflict (slug) do nothing;