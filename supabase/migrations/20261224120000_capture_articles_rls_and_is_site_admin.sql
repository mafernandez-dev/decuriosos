-- Captura de lo que ya existe en producción (verificado 24 dic 2026 en el
-- SQL Editor de Supabase): la función is_site_admin() y las políticas RLS
-- de articles se crearon fuera de migraciones. Este archivo las deja en el
-- repo para que el esquema sea reproducible; es idempotente y no cambia el
-- comportamiento actual.
--
-- Nota: la tabla public.site_admins (user_id) también existe en producción
-- y su definición/policies quedan pendientes de capturar.

create or replace function public.is_site_admin()
returns boolean
language sql
stable security definer
set search_path to 'public'
as $function$
  select exists (
    select 1
    from public.site_admins
    where user_id = auth.uid()
  );
$function$;

alter table public.articles enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'articles' and policyname = 'Published articles are public') then
    create policy "Published articles are public" on public.articles
      for select to anon, authenticated
      using ((status = 'published'::text) and (published_at is not null) and (published_at <= now()));
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'articles' and policyname = 'Admins can view all articles') then
    create policy "Admins can view all articles" on public.articles
      for select to authenticated
      using (is_site_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'articles' and policyname = 'Admins can insert articles') then
    create policy "Admins can insert articles" on public.articles
      for insert to authenticated
      with check (is_site_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'articles' and policyname = 'Admins can update articles') then
    create policy "Admins can update articles" on public.articles
      for update to authenticated
      using (is_site_admin())
      with check (is_site_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'articles' and policyname = 'Admins can delete articles') then
    create policy "Admins can delete articles" on public.articles
      for delete to authenticated
      using (is_site_admin());
  end if;
end $$;
