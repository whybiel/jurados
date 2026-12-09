-- Admin dono da votação pode apagar participantes, notas e resultados.
-- Grupos, critérios e a configuração da votação permanecem.

create or replace function public.reset_voting_results(target_voting_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'É necessário estar autenticado.';
  end if;

  if not public.current_user_is_admin() then
    raise exception 'Apenas um administrador pode resetar a votação.';
  end if;

  if not exists (
    select 1
    from public.votings
    where id = target_voting_id
      and owner_id = (select auth.uid())
  ) then
    raise exception 'Votação não encontrada.';
  end if;

  delete from public.evaluation_scores
  where evaluation_id in (
    select id from public.evaluations where voting_id = target_voting_id
  );

  delete from public.evaluations
  where voting_id = target_voting_id;

  delete from public.jury_participants
  where voting_id = target_voting_id;
end;
$$;

revoke all on function public.reset_voting_results(uuid) from public, anon;
grant execute on function public.reset_voting_results(uuid) to authenticated;

notify pgrst, 'reload schema';
