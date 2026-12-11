-- Remove a pergunta "A solução é viável no dia a dia da operação?"
-- e redistribui o peso das três perguntas restantes (40 / 40 / 20).

update public.evaluation_scores as score
set score = recalculated.value
from (
  select
    item.evaluation_score_id,
    round(sum(item.score * item.weight) / nullif(sum(item.weight), 0), 2) as value
  from public.evaluation_score_items as item
  where public.normalize_label(item.label) not like 'a solucao e viavel no dia a dia da operacao%'
  group by item.evaluation_score_id
) as recalculated
where score.id = recalculated.evaluation_score_id
  and exists (
    select 1
    from public.evaluation_score_items as removed
    where removed.evaluation_score_id = score.id
      and public.normalize_label(removed.label) like 'a solucao e viavel no dia a dia da operacao%'
  );

delete from public.evaluation_score_items
where public.normalize_label(label) like 'a solucao e viavel no dia a dia da operacao%';

delete from public.criterion_questions
where public.normalize_label(prompt) like 'a solucao e viavel no dia a dia da operacao%';

update public.criterion_questions
set weight = 40
where public.normalize_label(prompt) like 'o grupo entendeu o problema de negocio da sua area%';

update public.criterion_questions
set weight = 40
where public.normalize_label(prompt) like 'o grupo incorporou suas orientacoes na solucao%';

update public.criterion_questions
set weight = 20
where public.normalize_label(prompt) like 'a equipe teve postura profissional e engajada na conversa%';
