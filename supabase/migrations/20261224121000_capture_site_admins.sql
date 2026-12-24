-- Captura de public.site_admins tal como existe en producción
-- (verificado 24 dic 2026 en el SQL Editor de Supabase), más un
-- endurecimiento: se revocan los privilegios de anon/authenticated.
-- La tabla ya tenía RLS activado y ninguna política, así que esos roles
-- no podían leer ni escribir; revocar los grants es defensa en profundidad
-- por si algún día se desactiva RLS o se agrega una política laxa.
-- is_site_admin() es security definer, así que sigue funcionando igual.

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.site_admins enable row level security;

revoke all on public.site_admins from anon, authenticated;
