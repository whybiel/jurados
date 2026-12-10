-- Promptathon: lista de jurados, perguntas-chave, rubrica, trava e denominador dinâmico.

create or replace function public.normalize_label(value text)
returns text
language sql
immutable
as $$
  select trim(
    regexp_replace(
      lower(
        translate(
          coalesce(value, ''),
          'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑÝáàâãäéèêëíìîïóòôõöúùûüçñý',
          'AAAAAEEEEIIIIOOOOOUUUUCNYaaaaaeeeeiiiiooooouuuucny'
        )
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- Votação: código curto e mínimos
-- ---------------------------------------------------------------------------
alter table public.votings
  add column if not exists short_code text,
  add column if not exists banca_min_raters int not null default 3,
  add column if not exists copilot_min_raters int not null default 2;

alter table public.votings
  drop constraint if exists votings_short_code_format;

alter table public.votings
  add constraint votings_short_code_format
  check (short_code is null or short_code ~ '^[a-z]+$');

create unique index if not exists votings_short_code_uidx
  on public.votings (short_code)
  where short_code is not null;

-- ---------------------------------------------------------------------------
-- Pessoas esperadas (banca e mentores)
-- ---------------------------------------------------------------------------
create table if not exists public.expected_jurors (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null references public.votings (id) on delete cascade,
  full_name text not null,
  name_key text not null,
  evaluator_profile text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expected_jurors_profile_check
    check (evaluator_profile in ('banca', 'mentores', 'gestores')),
  constraint expected_jurors_name_not_blank check (length(trim(full_name)) > 0),
  unique (voting_id, name_key)
);

create index if not exists expected_jurors_voting_id_idx
  on public.expected_jurors (voting_id);

create or replace function public.set_expected_juror_name_key()
returns trigger
language plpgsql
as $$
begin
  new.name_key := public.normalize_label(new.full_name);
  return new;
end;
$$;

drop trigger if exists expected_jurors_name_key on public.expected_jurors;
create trigger expected_jurors_name_key
  before insert or update of full_name on public.expected_jurors
  for each row execute function public.set_expected_juror_name_key();

drop trigger if exists expected_jurors_set_updated_at on public.expected_jurors;
create trigger expected_jurors_set_updated_at
  before update on public.expected_jurors
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Participantes: chave tolerante, projeto e conclusão
-- ---------------------------------------------------------------------------
alter table public.jury_participants
  add column if not exists name_key text,
  add column if not exists project_name text,
  add column if not exists concluded_at timestamptz,
  add column if not exists expected_juror_id uuid references public.expected_jurors (id) on delete set null;

update public.jury_participants
set name_key = public.normalize_label(full_name)
where name_key is null or length(trim(name_key)) = 0;

alter table public.jury_participants
  alter column name_key set not null;

drop index if exists jury_participants_voting_name_uidx;

create unique index if not exists jury_participants_voting_name_key_uidx
  on public.jury_participants (voting_id, name_key);

create or replace function public.bind_expected_juror()
returns trigger
language plpgsql
as $$
declare
  expected public.expected_jurors%rowtype;
begin
  if tg_op = 'UPDATE' and old.expected_juror_id is not null then
    new.full_name := old.full_name;
    new.name_key := old.name_key;
    new.evaluator_profile := old.evaluator_profile;
    new.expected_juror_id := old.expected_juror_id;
    return new;
  end if;

  new.name_key := public.normalize_label(new.full_name);

  select * into expected
  from public.expected_jurors
  where voting_id = new.voting_id
    and name_key = new.name_key;

  if found then
    new.expected_juror_id := expected.id;
    new.evaluator_profile := expected.evaluator_profile;
    new.full_name := expected.full_name;
  end if;

  return new;
end;
$$;

drop trigger if exists jury_participants_bind_expected on public.jury_participants;
create trigger jury_participants_bind_expected
  before insert or update of full_name, evaluator_profile, expected_juror_id
  on public.jury_participants
  for each row execute function public.bind_expected_juror();

-- ---------------------------------------------------------------------------
-- Pontos avaliados: tipo de resposta e perguntas-chave
-- ---------------------------------------------------------------------------
alter table public.criteria
  add column if not exists input_kind text not null default 'score';

alter table public.criteria
  drop constraint if exists criteria_input_kind_check;

alter table public.criteria
  add constraint criteria_input_kind_check
  check (input_kind in ('score', 'rubric', 'attendance', 'questions'));

update public.criteria
set
  weight = case
    when public.normalize_label(name) like 'valor e impacto%' then 20
    when public.normalize_label(name) like 'comunicacao%' then 25
    when public.normalize_label(name) like 'uso do copilot%' then 30
    when public.normalize_label(name) like 'trabalho em equipe%' then 15
    when public.normalize_label(name) like 'integracao com os lider%' then 10
    else weight
  end,
  input_kind = case
    when public.normalize_label(name) like 'valor e impacto%' then 'score'
    when public.normalize_label(name) like 'comunicacao%' then 'score'
    when public.normalize_label(name) like 'uso do copilot%' then 'rubric'
    when public.normalize_label(name) like 'trabalho em equipe%' then 'attendance'
    when public.normalize_label(name) like 'integracao com os lider%' then 'questions'
    else input_kind
  end
where public.normalize_label(name) like 'valor e impacto%'
   or public.normalize_label(name) like 'comunicacao%'
   or public.normalize_label(name) like 'uso do copilot%'
   or public.normalize_label(name) like 'trabalho em equipe%'
   or public.normalize_label(name) like 'integracao com os lider%';

create table if not exists public.criterion_questions (
  id uuid primary key default gen_random_uuid(),
  criterion_id uuid not null references public.criteria (id) on delete cascade,
  position int not null default 1,
  prompt text not null,
  weight numeric(5, 2) not null check (weight >= 0 and weight <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (criterion_id, position)
);

create index if not exists criterion_questions_criterion_id_idx
  on public.criterion_questions (criterion_id);

drop trigger if exists criterion_questions_set_updated_at on public.criterion_questions;
create trigger criterion_questions_set_updated_at
  before update on public.criterion_questions
  for each row execute function public.set_updated_at();

insert into public.criterion_questions (criterion_id, position, prompt, weight)
select criterion.id, question.position, question.prompt, question.weight
from public.criteria as criterion
cross join (
  values
    (1, 'O grupo entendeu o problema de negócio da sua área?', 30),
    (2, 'O grupo incorporou suas orientações na solução?', 30),
    (3, 'A solução é viável no dia a dia da operação?', 25),
    (4, 'A equipe teve postura profissional e engajada na conversa?', 15)
) as question(position, prompt, weight)
where public.normalize_label(criterion.name) like 'integracao com os lider%'
  and not exists (
    select 1
    from public.criterion_questions as existing
    where existing.criterion_id = criterion.id
  );

-- ---------------------------------------------------------------------------
-- Avaliações travadas e detalhe da nota
-- ---------------------------------------------------------------------------
alter table public.evaluations
  add column if not exists is_locked boolean not null default true;

alter table public.evaluation_scores
  alter column score drop not null;

alter table public.evaluation_scores
  drop constraint if exists evaluation_scores_score_check;

alter table public.evaluation_scores
  add constraint evaluation_scores_score_check
  check (score is null or (score >= 0 and score <= 10));

alter table public.evaluation_scores
  add column if not exists abstained boolean not null default false,
  add column if not exists prompt_text text not null default '',
  add column if not exists justification text not null default '',
  add column if not exists origin text not null default 'manual';

alter table public.evaluation_scores
  drop constraint if exists evaluation_scores_origin_check;

alter table public.evaluation_scores
  add constraint evaluation_scores_origin_check
  check (origin in ('manual'));

alter table public.evaluation_scores
  drop constraint if exists evaluation_scores_abstained_check;

alter table public.evaluation_scores
  add constraint evaluation_scores_abstained_check
  check (
    (abstained = true and score is null)
    or (abstained = false and score is not null)
  );

create table if not exists public.evaluation_score_items (
  id uuid primary key default gen_random_uuid(),
  evaluation_score_id uuid not null references public.evaluation_scores (id) on delete cascade,
  item_key text not null,
  label text not null default '',
  score numeric(4, 2) not null check (score >= 0 and score <= 10),
  weight numeric(5, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique (evaluation_score_id, item_key)
);

create index if not exists evaluation_score_items_score_id_idx
  on public.evaluation_score_items (evaluation_score_id);

-- ---------------------------------------------------------------------------
-- Banca conhecida da votação promptathon
-- ---------------------------------------------------------------------------
insert into public.expected_jurors (voting_id, full_name, evaluator_profile, name_key)
select voting.id, person.full_name, 'banca', public.normalize_label(person.full_name)
from public.votings as voting
cross join (
  values
    ('Waldirene Soares De Almeida'),
    ('Amanda Araujo Nakano'),
    ('Jonatan Melo Freitas'),
    ('Eduardo Fernando Pavan'),
    ('Talles Sanavria')
) as person(full_name)
where voting.slug like 'promptathon%'
on conflict (voting_id, name_key) do nothing;

update public.votings
set short_code = 'promptathon'
where id = (
  select id
  from public.votings
  where slug like 'promptathon%'
  order by created_at
  limit 1
)
and short_code is null;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.expected_jurors enable row level security;
alter table public.criterion_questions enable row level security;
alter table public.evaluation_score_items enable row level security;

drop policy if exists "expected_jurors_select" on public.expected_jurors;
create policy "expected_jurors_select"
  on public.expected_jurors for select
  using (
    exists (
      select 1 from public.votings as voting
      where voting.id = expected_jurors.voting_id
        and (
          voting.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and voting.owner_id = auth.uid())
        )
    )
  );

drop policy if exists "expected_jurors_write_admin" on public.expected_jurors;
create policy "expected_jurors_write_admin"
  on public.expected_jurors for all
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings as voting
      where voting.id = expected_jurors.voting_id and voting.owner_id = auth.uid()
    )
  )
  with check (
    public.current_user_is_admin()
    and exists (
      select 1 from public.votings as voting
      where voting.id = expected_jurors.voting_id and voting.owner_id = auth.uid()
    )
  );

drop policy if exists "criterion_questions_select" on public.criterion_questions;
create policy "criterion_questions_select"
  on public.criterion_questions for select
  using (
    exists (
      select 1
      from public.criteria as criterion
      join public.votings as voting on voting.id = criterion.voting_id
      where criterion.id = criterion_questions.criterion_id
        and (
          voting.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and voting.owner_id = auth.uid())
        )
    )
  );

drop policy if exists "criterion_questions_write_admin" on public.criterion_questions;
create policy "criterion_questions_write_admin"
  on public.criterion_questions for all
  to authenticated
  using (
    public.current_user_is_admin()
    and exists (
      select 1
      from public.criteria as criterion
      join public.votings as voting on voting.id = criterion.voting_id
      where criterion.id = criterion_questions.criterion_id
        and voting.owner_id = auth.uid()
    )
  )
  with check (
    public.current_user_is_admin()
    and exists (
      select 1
      from public.criteria as criterion
      join public.votings as voting on voting.id = criterion.voting_id
      where criterion.id = criterion_questions.criterion_id
        and voting.owner_id = auth.uid()
    )
  );

drop policy if exists "evaluations_update_public" on public.evaluations;
create policy "evaluations_update_public"
  on public.evaluations for update
  using (
    is_locked = false
    and exists (
      select 1 from public.votings as voting
      where voting.id = evaluations.voting_id and voting.status = 'in_progress'
    )
  )
  with check (
    is_locked = true
    and exists (
      select 1 from public.votings as voting
      where voting.id = evaluations.voting_id and voting.status = 'in_progress'
    )
  );

drop policy if exists "evaluations_delete_unlocked" on public.evaluations;
create policy "evaluations_delete_unlocked"
  on public.evaluations for delete
  using (
    is_locked = false
    and exists (
      select 1 from public.votings as voting
      where voting.id = evaluations.voting_id and voting.status = 'in_progress'
    )
  );

drop policy if exists "evaluation_scores_insert_public" on public.evaluation_scores;
create policy "evaluation_scores_insert_public"
  on public.evaluation_scores for insert
  with check (
    exists (
      select 1
      from public.evaluations as evaluation
      join public.votings as voting on voting.id = evaluation.voting_id
      where evaluation.id = evaluation_scores.evaluation_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  );

drop policy if exists "evaluation_scores_update_public" on public.evaluation_scores;
create policy "evaluation_scores_update_public"
  on public.evaluation_scores for update
  using (
    exists (
      select 1
      from public.evaluations as evaluation
      join public.votings as voting on voting.id = evaluation.voting_id
      where evaluation.id = evaluation_scores.evaluation_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  )
  with check (
    exists (
      select 1
      from public.evaluations as evaluation
      join public.votings as voting on voting.id = evaluation.voting_id
      where evaluation.id = evaluation_scores.evaluation_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  );

drop policy if exists "evaluation_scores_delete_public" on public.evaluation_scores;
create policy "evaluation_scores_delete_public"
  on public.evaluation_scores for delete
  using (
    exists (
      select 1
      from public.evaluations as evaluation
      join public.votings as voting on voting.id = evaluation.voting_id
      where evaluation.id = evaluation_scores.evaluation_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  );

drop policy if exists "evaluation_score_items_select" on public.evaluation_score_items;
create policy "evaluation_score_items_select"
  on public.evaluation_score_items for select
  using (
    exists (
      select 1
      from public.evaluation_scores as score
      join public.evaluations as evaluation on evaluation.id = score.evaluation_id
      join public.votings as voting on voting.id = evaluation.voting_id
      where score.id = evaluation_score_items.evaluation_score_id
        and (
          voting.status in ('in_progress', 'closed')
          or (public.current_user_is_admin() and voting.owner_id = auth.uid())
        )
    )
  );

drop policy if exists "evaluation_score_items_insert_public" on public.evaluation_score_items;
create policy "evaluation_score_items_insert_public"
  on public.evaluation_score_items for insert
  with check (
    exists (
      select 1
      from public.evaluation_scores as score
      join public.evaluations as evaluation on evaluation.id = score.evaluation_id
      join public.votings as voting on voting.id = evaluation.voting_id
      where score.id = evaluation_score_items.evaluation_score_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  );

drop policy if exists "evaluation_score_items_delete_public" on public.evaluation_score_items;
create policy "evaluation_score_items_delete_public"
  on public.evaluation_score_items for delete
  using (
    exists (
      select 1
      from public.evaluation_scores as score
      join public.evaluations as evaluation on evaluation.id = score.evaluation_id
      join public.votings as voting on voting.id = evaluation.voting_id
      where score.id = evaluation_score_items.evaluation_score_id
        and voting.status = 'in_progress'
        and evaluation.is_locked = false
    )
  );

grant select, insert, update, delete on public.expected_jurors to anon, authenticated;
grant select, insert, update, delete on public.criterion_questions to anon, authenticated;
grant select, insert, update, delete on public.evaluation_score_items to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Ações do admin sobre cadastros
-- ---------------------------------------------------------------------------
create or replace function public.assert_voting_owner(target_voting_id uuid)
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
    raise exception 'Apenas um administrador pode fazer isso.';
  end if;

  if not exists (
    select 1
    from public.votings
    where id = target_voting_id
      and owner_id = (select auth.uid())
  ) then
    raise exception 'Votação não encontrada.';
  end if;
end;
$$;

create or replace function public.merge_jury_participants(keep_id uuid, drop_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  keep_voting uuid;
  drop_voting uuid;
  evaluation_row record;
begin
  select voting_id into keep_voting from public.jury_participants where id = keep_id;
  select voting_id into drop_voting from public.jury_participants where id = drop_id;

  if keep_voting is null or drop_voting is null or keep_voting <> drop_voting then
    raise exception 'Escolha dois cadastros da mesma votação.';
  end if;

  if keep_id = drop_id then
    raise exception 'Escolha dois cadastros diferentes.';
  end if;

  perform public.assert_voting_owner(keep_voting);

  for evaluation_row in
    select id, group_id from public.evaluations where jury_participant_id = drop_id
  loop
    if exists (
      select 1
      from public.evaluations
      where jury_participant_id = keep_id
        and group_id = evaluation_row.group_id
    ) then
      delete from public.evaluations where id = evaluation_row.id;
    else
      update public.evaluations
      set jury_participant_id = keep_id
      where id = evaluation_row.id;
    end if;
  end loop;

  update public.jury_participants as keep
  set
    project_name = coalesce(keep.project_name, drop_row.project_name),
    concluded_at = coalesce(keep.concluded_at, drop_row.concluded_at)
  from public.jury_participants as drop_row
  where keep.id = keep_id
    and drop_row.id = drop_id;

  delete from public.jury_participants where id = drop_id;
end;
$$;

create or replace function public.reset_jury_participant(target_participant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_voting uuid;
begin
  select voting_id into target_voting
  from public.jury_participants
  where id = target_participant_id;

  if target_voting is null then
    raise exception 'Cadastro não encontrado.';
  end if;

  perform public.assert_voting_owner(target_voting);

  delete from public.evaluations where jury_participant_id = target_participant_id;

  update public.jury_participants
  set concluded_at = null
  where id = target_participant_id;
end;
$$;

create or replace function public.delete_jury_participant(target_participant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_voting uuid;
begin
  select voting_id into target_voting
  from public.jury_participants
  where id = target_participant_id;

  if target_voting is null then
    raise exception 'Cadastro não encontrado.';
  end if;

  perform public.assert_voting_owner(target_voting);

  delete from public.jury_participants where id = target_participant_id;
end;
$$;

create or replace function public.unlock_jury_evaluation(
  target_participant_id uuid,
  target_group_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_voting uuid;
begin
  select voting_id into target_voting
  from public.jury_participants
  where id = target_participant_id;

  if target_voting is null then
    raise exception 'Cadastro não encontrado.';
  end if;

  perform public.assert_voting_owner(target_voting);

  update public.evaluations
  set is_locked = false
  where jury_participant_id = target_participant_id
    and group_id = target_group_id;

  if not found then
    raise exception 'Avaliação não encontrada.';
  end if;

  update public.jury_participants
  set concluded_at = null
  where id = target_participant_id;
end;
$$;

revoke all on function public.assert_voting_owner(uuid) from public, anon;
revoke all on function public.merge_jury_participants(uuid, uuid) from public, anon;
revoke all on function public.reset_jury_participant(uuid) from public, anon;
revoke all on function public.delete_jury_participant(uuid) from public, anon;
revoke all on function public.unlock_jury_evaluation(uuid, uuid) from public, anon;

grant execute on function public.merge_jury_participants(uuid, uuid) to authenticated;
grant execute on function public.reset_jury_participant(uuid) to authenticated;
grant execute on function public.delete_jury_participant(uuid) to authenticated;
grant execute on function public.unlock_jury_evaluation(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
