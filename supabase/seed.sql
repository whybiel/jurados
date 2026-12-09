-- vota. — seed Festival de Talentos 2026
-- Pré-requisitos:
--   1. Rodar 001_init.sql e 002_rls.sql
--   2. Trocar o e-mail abaixo pelo seu e-mail de admin
--   3. (Opcional) criar um usuário Auth com esse e-mail via Magic Link e
--      depois atualizar owner_id das votações para o uuid do profile

-- ---------------------------------------------------------------------------
-- 1) Primeiro e-mail na allowlist (edite antes de rodar)
-- ---------------------------------------------------------------------------
insert into public.admin_emails (email)
values ('admin@vota.app')
on conflict (email) do nothing;

-- ---------------------------------------------------------------------------
-- 2) Seed da votação principal
--    Usa um owner placeholder. Após o primeiro login, rode:
--      update public.votings
--      set owner_id = (select id from public.profiles where email = 'seu@email.com')
--      where slug = 'festival-de-talentos-2026';
-- ---------------------------------------------------------------------------
do $$
declare
  v_owner uuid;
  v_voting uuid := '11111111-1111-1111-1111-111111111111';
  g1 uuid := '22222222-2222-2222-2222-222222222201';
  g2 uuid := '22222222-2222-2222-2222-222222222202';
  g3 uuid := '22222222-2222-2222-2222-222222222203';
  g4 uuid := '22222222-2222-2222-2222-222222222204';
  g5 uuid := '22222222-2222-2222-2222-222222222205';
  g6 uuid := '22222222-2222-2222-2222-222222222206';
  c1 uuid := '33333333-3333-3333-3333-333333333301';
  c2 uuid := '33333333-3333-3333-3333-333333333302';
  c3 uuid := '33333333-3333-3333-3333-333333333303';
  c4 uuid := '33333333-3333-3333-3333-333333333304';
begin
  select id into v_owner from public.profiles limit 1;

  if v_owner is null then
    -- Placeholder: o trigger de auth criará profiles reais depois.
    -- Inserimos um profile sintético só se necessário para FK (não recomendado em prod).
    -- Preferência: faça login magic link primeiro, depois rode este seed.
    raise notice 'Nenhum profile encontrado. Insira o admin_emails e faça login antes do seed completo.';
    raise notice 'Allowlist já pode ter sido inserida. Abortando seed de votação.';
    return;
  end if;

  insert into public.votings (
    id, owner_id, name, slug, code, tagline, description, status, entry_label,
    access_mode, score_scale, score_interval, score_calculation,
    starts_at, ends_at
  ) values (
    v_voting,
    v_owner,
    'Festival de Talentos 2026',
    'festival-de-talentos-2026',
    '01',
    'Criatividade no palco. Transparência na decisão.',
    'Avalie as apresentações e ajude a reconhecer os talentos desta edição.',
    'in_progress',
    'grupos',
    'Jurados com o link de acesso',
    '0 a 10',
    '1 ponto',
    'Média ponderada',
    '2026-12-07 09:00:00-03',
    '2026-12-12 18:00:00-03'
  )
  on conflict (id) do update set
    name = excluded.name,
    tagline = excluded.tagline,
    description = excluded.description,
    status = excluded.status,
    updated_at = now();

  insert into public.groups (id, voting_id, position, name, tagline, modality, color, is_active) values
    (g1, v_voting, 1, 'Grupo Aurora', 'Movimento que transforma', 'Dança', '#FF0078', true),
    (g2, v_voting, 2, 'Vozes do Amanhã', 'Uma nova forma de ouvir', 'Música', '#00B2FF', true),
    (g3, v_voting, 3, 'Coletivo Prisma', 'Histórias em cena', 'Teatro', '#FFB800', true),
    (g4, v_voting, 4, 'Companhia Movimento', 'Expressão em cada gesto', 'Dança', '#7C3AED', true),
    (g5, v_voting, 5, 'Banda Horizonte', 'Conexões pelo som', 'Música', '#10B981', true),
    (g6, v_voting, 6, 'Núcleo Essência', 'Arte que aproxima', 'Teatro', '#F97316', true)
  on conflict (id) do update set
    name = excluded.name,
    tagline = excluded.tagline,
    color = excluded.color,
    updated_at = now();

  insert into public.criteria (id, voting_id, position, name, description, weight) values
    (c1, v_voting, 1, 'Criatividade', 'Originalidade e inovação da proposta.', 25),
    (c2, v_voting, 2, 'Técnica', 'Domínio e execução da apresentação.', 25),
    (c3, v_voting, 3, 'Apresentação', 'Clareza, expressão e presença de palco.', 25),
    (c4, v_voting, 4, 'Impacto', 'Capacidade de envolver e surpreender.', 25)
  on conflict (id) do update set
    name = excluded.name,
    description = excluded.description,
    weight = excluded.weight,
    updated_at = now();
end $$;
