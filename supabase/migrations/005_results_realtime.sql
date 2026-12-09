-- Publica as tabelas da avaliação no Realtime para a tela de resultados
-- atualizar no momento em que um jurado envia a nota.

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'jury_participants'
  ) then
    alter publication supabase_realtime add table public.jury_participants;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'evaluations'
  ) then
    alter publication supabase_realtime add table public.evaluations;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'evaluation_scores'
  ) then
    alter publication supabase_realtime add table public.evaluation_scores;
  end if;
end $$;
