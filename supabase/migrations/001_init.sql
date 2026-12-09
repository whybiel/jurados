-- vota. — schema inicial
-- Rode no SQL Editor do Supabase (ou via CLI: supabase db push)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profiles (espelha auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Allowlist de admins (login só por e-mail/magic link)
-- ---------------------------------------------------------------------------
create table public.admin_emails (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint admin_emails_email_lower check (email = lower(email))
);

create index admin_emails_email_idx on public.admin_emails (email);

create or replace function public.is_admin_email(check_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_emails
    where email = lower(check_email)
  );
$$;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin_email(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- ---------------------------------------------------------------------------
-- Votações
-- ---------------------------------------------------------------------------
create table public.votings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  slug text not null unique,
  code text not null default '01',
  tagline text not null default '',
  description text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'in_progress', 'closed')),
  entry_label text not null default 'grupos'
    check (entry_label in ('grupos', 'participantes')),
  access_mode text not null default 'Jurados com o link de acesso',
  score_scale text not null default '0 a 10',
  score_interval text not null default '1 ponto',
  score_calculation text not null default 'Média ponderada',
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index votings_owner_id_idx on public.votings (owner_id);
create index votings_slug_idx on public.votings (slug);

-- ---------------------------------------------------------------------------
-- Grupos
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null references public.votings (id) on delete cascade,
  position int not null default 1,
  name text not null,
  tagline text not null default '',
  modality text not null default '',
  color text not null default '#FF0078'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (voting_id, position)
);

create index groups_voting_id_idx on public.groups (voting_id);

-- ---------------------------------------------------------------------------
-- Critérios
-- ---------------------------------------------------------------------------
create table public.criteria (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null references public.votings (id) on delete cascade,
  position int not null default 1,
  name text not null,
  description text not null default '',
  weight numeric(5, 2) not null default 0
    check (weight >= 0 and weight <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (voting_id, position)
);

create index criteria_voting_id_idx on public.criteria (voting_id);

-- ---------------------------------------------------------------------------
-- Jurados (sem Auth — nome + votação)
-- ---------------------------------------------------------------------------
create table public.jury_participants (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null references public.votings (id) on delete cascade,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jury_participants_name_not_blank check (length(trim(full_name)) > 0)
);

create unique index jury_participants_voting_name_uidx
  on public.jury_participants (voting_id, lower(full_name));

create index jury_participants_voting_id_idx on public.jury_participants (voting_id);

-- ---------------------------------------------------------------------------
-- Avaliações
-- ---------------------------------------------------------------------------
create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null references public.votings (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  jury_participant_id uuid not null references public.jury_participants (id) on delete cascade,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (voting_id, group_id, jury_participant_id)
);

create index evaluations_voting_id_idx on public.evaluations (voting_id);
create index evaluations_group_id_idx on public.evaluations (group_id);
create index evaluations_jury_participant_id_idx on public.evaluations (jury_participant_id);

create table public.evaluation_scores (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations (id) on delete cascade,
  criterion_id uuid not null references public.criteria (id) on delete cascade,
  score numeric(4, 2) not null check (score >= 0 and score <= 10),
  created_at timestamptz not null default now(),
  unique (evaluation_id, criterion_id)
);

create index evaluation_scores_evaluation_id_idx on public.evaluation_scores (evaluation_id);
create index evaluation_scores_criterion_id_idx on public.evaluation_scores (criterion_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger votings_set_updated_at
  before update on public.votings
  for each row execute function public.set_updated_at();

create trigger groups_set_updated_at
  before update on public.groups
  for each row execute function public.set_updated_at();

create trigger criteria_set_updated_at
  before update on public.criteria
  for each row execute function public.set_updated_at();

create trigger jury_participants_set_updated_at
  before update on public.jury_participants
  for each row execute function public.set_updated_at();

create trigger evaluations_set_updated_at
  before update on public.evaluations
  for each row execute function public.set_updated_at();
