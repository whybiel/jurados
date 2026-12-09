-- Cada critério pertence a um perfil. O jurado só avalia os critérios do perfil
-- que escolheu. A nota final continua usando o peso de todos os critérios.

alter table public.criteria
  add column if not exists evaluator_profile text not null default 'banca';

alter table public.jury_participants
  add column if not exists evaluator_profile text not null default 'banca';

update public.criteria
set evaluator_profile = case
  when lower(translate(name, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) like 'valor e impacto%'
    or lower(translate(name, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) like 'comunicacao%'
    then 'banca'
  when lower(translate(name, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) like 'uso do copilot%'
    or lower(translate(name, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) like 'trabalho em equipe%'
    then 'mentores'
  when lower(translate(name, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc')) like 'integracao com os lider%'
    then 'gestores'
  else evaluator_profile
end;

alter table public.criteria
  drop constraint if exists criteria_evaluator_profile_check;

alter table public.criteria
  add constraint criteria_evaluator_profile_check
  check (evaluator_profile in ('banca', 'mentores', 'gestores'));

alter table public.jury_participants
  drop constraint if exists jury_participants_evaluator_profile_check;

alter table public.jury_participants
  add constraint jury_participants_evaluator_profile_check
  check (evaluator_profile in ('banca', 'mentores', 'gestores'));
