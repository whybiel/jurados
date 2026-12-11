-- Pesos e enunciados oficiais do Promptathon 2026.
-- Quem avalia cada ponto e o tipo de resposta permanecem os mesmos.

update public.criteria
set
  position = 1,
  name = 'Cumprimento do Desafio',
  description = 'O vídeo cumpriu a proposta, conectando os 05 projetos e demonstrando seu valor para a Aché?',
  weight = 35
where public.normalize_label(name) like 'valor e impacto%'
   or public.normalize_label(name) like 'cumprimento do desafio%';

update public.criteria
set
  position = 2,
  name = 'Abrangência e Criatividade da Narrativa',
  description = 'A narrativa contemplou todos os projetos de forma criativa, clara e envolvente?',
  weight = 25
where public.normalize_label(name) like 'comunicacao%'
   or public.normalize_label(name) like 'abrangencia e criatividade da narrativa%';

update public.criteria
set
  position = 3,
  name = 'Uso do Microsoft Copilot',
  description = 'Qualidade dos prompts e aproveitamento do Copilot na construção do vídeo.',
  weight = 15
where public.normalize_label(name) like 'uso do copilot%'
   or public.normalize_label(name) like 'uso do microsoft copilot%';

update public.criteria
set
  position = 4,
  name = 'Interação com a Bancada de Líderes',
  description = 'Qualidade das perguntas e aproveitamento das orientações recebidas.',
  weight = 15
where public.normalize_label(name) like 'integracao com os lider%'
   or public.normalize_label(name) like 'interacao com a bancada%';

update public.criteria
set
  position = 5,
  name = 'Organização da Equipe',
  description = 'Distribuição das atividades e colaboração durante a execução.',
  weight = 10
where public.normalize_label(name) like 'trabalho em equipe%'
   or public.normalize_label(name) like 'organizacao da equipe%';
