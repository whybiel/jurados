-- vota. — Row Level Security

alter table public.profiles enable row level security;
alter table public.admin_emails enable row level security;
alter table public.votings enable row level security;
alter table public.groups enable row level security;
alter table public.criteria enable row level security;
alter table public.jury_participants enable row level security;
alter table public.evaluations enable row level security;
alter table public.evaluation_scores enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.current_user_is_admin());

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- Admin emails (allowlist)
-- ---------------------------------------------------------------------------
create policy "admin_emails_select_admins"
  on public.admin_emails for select
  using (public.current_user_is_admin());

create policy "admin_emails_insert_admins"
  on public.admin_emails for insert
  with check (public.current_user_is_admin());

create policy "admin_emails_delete_admins"
  on public.admin_emails for delete
  using (public.current_user_is_admin());

-- Bootstrap: permite o primeiro insert quando a tabela ainda está vazia
-- (rodado como service role no seed / SQL Editor). Políticas acima cobrem o app.

-- ---------------------------------------------------------------------------
-- Votings
-- ---------------------------------------------------------------------------
create policy "votings_select_admin_owner"
  on public.votings for select
  to authenticated
  using (public.current_user_is_admin() and owner_id = auth.uid());

create policy "votings_select_public_active"
  on public.votings for select
  to anon, authenticated
  using (status in ('in_progress', 'closed'));

create policy "votings_insert_admin"
  on public.votings for insert
  to authenticated
  with check (public.current_user_is_admin() and owner_id = auth.uid());

create policy "votings_update_admin_owner"
  on public.votings for update
  to authenticated
  using (public.current_user_is_admin() and owner_id = auth.uid())
  with check (public.current_user_is_admin() and owner_id = auth.uid());

create policy "votings_delete_admin_owner"
  on public.votings for delete
  to authenticated
  using (public.current_user_is_admin() and owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Groups / Criteria (filhos da votação)
-- ---------------------------------------------------------------------------
create policy "groups_select_related"
  on public.groups for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = groups.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and v.owner_id = auth.uid())
        )
    )
  );

create policy "groups_write_admin"
  on public.groups for all
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings v
      where v.id = groups.voting_id and v.owner_id = auth.uid()
    )
  )
  with check (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings v
      where v.id = groups.voting_id and v.owner_id = auth.uid()
    )
  );

create policy "criteria_select_related"
  on public.criteria for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = criteria.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and v.owner_id = auth.uid())
        )
    )
  );

create policy "criteria_write_admin"
  on public.criteria for all
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings v
      where v.id = criteria.voting_id and v.owner_id = auth.uid()
    )
  )
  with check (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings v
      where v.id = criteria.voting_id and v.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Jury participants (público pode upsert na votação aberta)
-- ---------------------------------------------------------------------------
create policy "jury_participants_select"
  on public.jury_participants for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and v.owner_id = auth.uid())
        )
    )
  );

create policy "jury_participants_insert_public"
  on public.jury_participants for insert
  with check (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id and v.status = 'in_progress'
    )
  );

create policy "jury_participants_update_public"
  on public.jury_participants for update
  using (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id and v.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1 from public.votings v
      where v.id = jury_participants.voting_id and v.status = 'in_progress'
    )
  );

-- ---------------------------------------------------------------------------
-- Evaluations + scores
-- ---------------------------------------------------------------------------
create policy "evaluations_select"
  on public.evaluations for select
  using (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id
        and (
          v.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and v.owner_id = auth.uid())
        )
    )
  );

create policy "evaluations_insert_public"
  on public.evaluations for insert
  with check (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id and v.status = 'in_progress'
    )
  );

create policy "evaluations_update_public"
  on public.evaluations for update
  using (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id and v.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1 from public.votings v
      where v.id = evaluations.voting_id and v.status = 'in_progress'
    )
  );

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
          or (public.current_user_is_admin() and v.owner_id = auth.uid())
        )
    )
  );

create policy "evaluation_scores_insert_public"
  on public.evaluation_scores for insert
  with check (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id and v.status = 'in_progress'
    )
  );

create policy "evaluation_scores_update_public"
  on public.evaluation_scores for update
  using (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id and v.status = 'in_progress'
    )
  )
  with check (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id and v.status = 'in_progress'
    )
  );

create policy "evaluation_scores_delete_public"
  on public.evaluation_scores for delete
  using (
    exists (
      select 1
      from public.evaluations e
      join public.votings v on v.id = e.voting_id
      where e.id = evaluation_scores.evaluation_id and v.status = 'in_progress'
    )
  );

-- ---------------------------------------------------------------------------
-- RPC: allowlist check para anon (antes do magic link)
-- ---------------------------------------------------------------------------
grant execute on function public.is_admin_email(text) to anon, authenticated;
grant execute on function public.current_user_is_admin() to authenticated;
