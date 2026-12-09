-- O período da votação passa a abrir e fechar a participação.
-- Sem datas, a votação fica em andamento. Antes do início, rascunho.
-- Depois do encerramento, encerrada. O jurado entra enquanto a janela está aberta,
-- mesmo que o status gravado ainda não tenha sido atualizado.

create or replace function public.voting_event_is_open(starts_at timestamptz, ends_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (starts_at is null or starts_at <= now())
     and (ends_at is null or ends_at >= now());
$$;

create or replace function public.voting_status_for_window(starts_at timestamptz, ends_at timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when ends_at is not null and ends_at <= now() then 'closed'
    when starts_at is not null and starts_at > now() then 'draft'
    else 'in_progress'
  end;
$$;

create or replace function public.sync_voting_status_from_window()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.status := public.voting_status_for_window(new.starts_at, new.ends_at);
  return new;
end;
$$;

drop trigger if exists votings_sync_status_from_window on public.votings;

create trigger votings_sync_status_from_window
  before insert or update on public.votings
  for each row execute function public.sync_voting_status_from_window();

revoke all on function public.sync_voting_status_from_window() from public, anon, authenticated;
grant execute on function public.voting_event_is_open(timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.voting_status_for_window(timestamptz, timestamptz) to anon, authenticated;

update public.votings
set status = public.voting_status_for_window(starts_at, ends_at)
where status is distinct from public.voting_status_for_window(starts_at, ends_at);

-- Leitura pública: votação encerrada, já publicada, ou com a janela aberta.
drop policy if exists "votings_select_public_active" on public.votings;
create policy "votings_select_public_active"
  on public.votings for select
  to anon, authenticated
  using (
    status in ('in_progress', 'closed')
    or public.voting_event_is_open(starts_at, ends_at)
  );

drop policy if exists "groups_select_related" on public.groups;
create policy "groups_select_related"
  on public.groups for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = groups.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or public.voting_event_is_open(v.starts_at, v.ends_at)
          or (public.current_user_is_admin() and v.owner_id = (select auth.uid()))
        )
    )
  );

drop policy if exists "criteria_select_related" on public.criteria;
create policy "criteria_select_related"
  on public.criteria for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = criteria.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or public.voting_event_is_open(v.starts_at, v.ends_at)
          or (public.current_user_is_admin() and v.owner_id = (select auth.uid()))
        )
    )
  );

drop policy if exists "jury_participants_select" on public.jury_participants;
create policy "jury_participants_select"
  on public.jury_participants for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or public.voting_event_is_open(v.starts_at, v.ends_at)
          or (public.current_user_is_admin() and v.owner_id = (select auth.uid()))
        )
    )
  );

drop policy if exists "jury_participants_insert_public" on public.jury_participants;
create policy "jury_participants_insert_public"
  on public.jury_participants for insert
  with check (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "jury_participants_update_public" on public.jury_participants;
create policy "jury_participants_update_public"
  on public.jury_participants for update
  using (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  )
  with check (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "evaluations_select" on public.evaluations;
create policy "evaluations_select"
  on public.evaluations for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or public.voting_event_is_open(v.starts_at, v.ends_at)
          or (public.current_user_is_admin() and v.owner_id = (select auth.uid()))
        )
    )
  );

drop policy if exists "evaluations_insert_public" on public.evaluations;
create policy "evaluations_insert_public"
  on public.evaluations for insert
  with check (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "evaluations_update_public" on public.evaluations;
create policy "evaluations_update_public"
  on public.evaluations for update
  using (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  )
  with check (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "evaluation_scores_select" on public.evaluation_scores;
create policy "evaluation_scores_select"
  on public.evaluation_scores for select
  using (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id
        and (
          v.status in ('in_progress', 'closed')
          or public.voting_event_is_open(v.starts_at, v.ends_at)
          or (public.current_user_is_admin() and v.owner_id = (select auth.uid()))
        )
    )
  );

drop policy if exists "evaluation_scores_insert_public" on public.evaluation_scores;
create policy "evaluation_scores_insert_public"
  on public.evaluation_scores for insert
  with check (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "evaluation_scores_update_public" on public.evaluation_scores;
create policy "evaluation_scores_update_public"
  on public.evaluation_scores for update
  using (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  )
  with check (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );

drop policy if exists "evaluation_scores_delete_public" on public.evaluation_scores;
create policy "evaluation_scores_delete_public"
  on public.evaluation_scores for delete
  using (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id
        and public.voting_event_is_open(v.starts_at, v.ends_at)
    )
  );
