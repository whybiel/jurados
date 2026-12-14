-- A bancada de líderes deixa de avaliar. A nota fica com banca e mentores.
-- Pesos: cumprimento 40, narrativa 30, Copilot 20, organização 10.

delete from public.jury_participants
where evaluator_profile = 'gestores';

delete from public.expected_jurors
where evaluator_profile = 'gestores';

delete from public.criteria
where evaluator_profile = 'gestores'
   or input_kind = 'questions'
   or public.normalize_label(name) like 'integracao com os lider%'
   or public.normalize_label(name) like 'interacao com a bancada%';

update public.criteria
set
  position = 1,
  name = 'Cumprimento do Desafio',
  description = 'O vídeo apresentou os 05 projetos, explicando seus objetivos e demonstrando o valor e o impacto para a Aché?',
  weight = 40
where public.normalize_label(name) like 'valor e impacto%'
   or public.normalize_label(name) like 'cumprimento do desafio%';

update public.criteria
set
  position = 2,
  name = 'Abrangência e Criatividade da Narrativa',
  description = 'Os projetos foram conectados em uma narrativa única, criativa e envolvente, com informações claras e bem organizadas?',
  weight = 30
where public.normalize_label(name) like 'comunicacao%'
   or public.normalize_label(name) like 'abrangencia e criatividade da narrativa%';

update public.criteria
set
  position = 3,
  name = 'Uso do Microsoft Copilot',
  description = 'A equipe utilizou o Copilot na construção do vídeo, demonstrando qualidade dos prompts e aproveitamento dos recursos da ferramenta.',
  weight = 20
where public.normalize_label(name) like 'uso do copilot%'
   or public.normalize_label(name) like 'uso do microsoft copilot%';

update public.criteria
set
  position = 4,
  name = 'Organização da Equipe',
  description = 'A equipe distribuiu as atividades, colaborou durante a execução e organizou o trabalho para cumprir o desafio?',
  weight = 10
where public.normalize_label(name) like 'trabalho em equipe%'
   or public.normalize_label(name) like 'organizacao da equipe%';

alter table public.criteria
  drop constraint if exists criteria_evaluator_profile_check;

alter table public.criteria
  add constraint criteria_evaluator_profile_check
  check (evaluator_profile in ('banca', 'mentores'));

alter table public.jury_participants
  drop constraint if exists jury_participants_evaluator_profile_check;

alter table public.jury_participants
  add constraint jury_participants_evaluator_profile_check
  check (evaluator_profile in ('banca', 'mentores'));

alter table public.expected_jurors
  drop constraint if exists expected_jurors_profile_check;

alter table public.expected_jurors
  add constraint expected_jurors_profile_check
  check (evaluator_profile in ('banca', 'mentores'));
