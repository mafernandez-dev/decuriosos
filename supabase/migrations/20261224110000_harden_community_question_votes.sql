-- Endurecimiento tras auditoría de seguridad (24 dic 2026).
-- La política de borrado de votos permitía a cualquier visitante anónimo
-- borrar TODOS los votos de una pregunta aprobada: no comprobaba que el
-- voto fuera suyo (con rol anon no hay identidad que comprobar).
-- El cliente público actual ni siquiera usa esta tabla, así que se retira
-- el borrado anónimo. Si se reactiva el "quitar voto", debe hacerse con
-- una RPC security definer que exija el voter_id del propio visitante.
drop policy if exists "Visitors can remove a vote from an approved question"
  on public.community_question_votes;
revoke delete on public.community_question_votes from anon, authenticated;
