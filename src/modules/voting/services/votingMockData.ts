import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { getDefaultGroupColor } from '../constants/groupColors'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../types/voting'

export const votingsMock: Voting[] = [
  {
    id: FEATURED_VOTING_ID,
    code: '01',
    name: 'Festival de Talentos 2026',
    tagline: 'Criatividade no palco. Transparência na decisão.',
    description: 'Avalie as apresentações e ajude a reconhecer os talentos desta edição.',
    status: 'in_progress',
    entryLabel: 'grupos',
    groupCount: 6,
    criterionCount: 4,
    juryCount: 12,
    completedJuryCount: 8,
    startsAt: '07/12/2026 · 09:00',
    endsAt: '12/12/2026 · 18:00',
    accessMode: 'Jurados com o link de acesso',
    shortCode: 'festival',
    bancaMinRaters: 3,
    copilotMinRaters: 2,
  },
  {
    id: 'mostra-de-projetos',
    code: '02',
    name: 'Mostra de Projetos',
    tagline: 'Ideias que merecem palco.',
    description: 'Votação encerrada com dados de exemplo.',
    status: 'closed',
    entryLabel: 'grupos',
    groupCount: 8,
    criterionCount: 5,
    juryCount: 0,
    completedJuryCount: 0,
    startsAt: '01/09/2026 · 09:00',
    endsAt: '05/09/2026 · 18:00',
    accessMode: 'Jurados com o link de acesso',
    shortCode: '',
    bancaMinRaters: 3,
    copilotMinRaters: 2,
  },
  {
    id: 'premio-destaque-da-equipe',
    code: '03',
    name: 'Prêmio Destaque da Equipe',
    tagline: 'Reconhecimento para quem faz acontecer.',
    description: 'Rascunho com dados de exemplo.',
    status: 'draft',
    entryLabel: 'participantes',
    groupCount: 4,
    criterionCount: 3,
    juryCount: 0,
    completedJuryCount: 0,
    startsAt: '',
    endsAt: '',
    accessMode: 'Jurados com o link de acesso',
    shortCode: '',
    bancaMinRaters: 3,
    copilotMinRaters: 2,
  },
]

const groupsWithoutColor = [
  { id: 'grupo-aurora', position: '01', name: 'Grupo Aurora', tagline: 'Movimento que transforma', modality: 'Dança', isActive: true },
  { id: 'vozes-do-amanha', position: '02', name: 'Vozes do Amanhã', tagline: 'Uma nova forma de ouvir', modality: 'Música', isActive: true },
  { id: 'coletivo-prisma', position: '03', name: 'Coletivo Prisma', tagline: 'Histórias em cena', modality: 'Teatro', isActive: true },
  { id: 'companhia-movimento', position: '04', name: 'Companhia Movimento', tagline: 'Expressão em cada gesto', modality: 'Dança', isActive: true },
  { id: 'banda-horizonte', position: '05', name: 'Banda Horizonte', tagline: 'Conexões pelo som', modality: 'Música', isActive: true },
  { id: 'nucleo-essencia', position: '06', name: 'Núcleo Essência', tagline: 'Arte que aproxima', modality: 'Teatro', isActive: true },
] as const

export const groupsMock: Group[] = groupsWithoutColor.map((group, index) => ({
  ...group,
  color: getDefaultGroupColor(index),
}))

export const criteriaMock: Criterion[] = [
  { id: 'criatividade', name: 'Criatividade', description: 'Originalidade e inovação da proposta.', weight: 30, evaluatorProfile: 'banca', inputKind: 'score', questions: [] },
  { id: 'tecnica', name: 'Técnica', description: 'Domínio e execução da apresentação.', weight: 25, evaluatorProfile: 'banca', inputKind: 'score', questions: [] },
  { id: 'apresentacao', name: 'Apresentação', description: 'Clareza, expressão e presença de palco.', weight: 20, evaluatorProfile: 'mentores', inputKind: 'score', questions: [] },
  { id: 'equipe', name: 'Trabalho em equipe', description: 'Colaboração na construção da solução.', weight: 15, evaluatorProfile: 'mentores', inputKind: 'attendance', questions: [] },
  { id: 'impacto', name: 'Impacto', description: 'Capacidade de envolver e surpreender.', weight: 10, evaluatorProfile: 'gestores', inputKind: 'questions', questions: [] },
]

export const scoringRuleMock: ScoringRule = {
  scale: '0 a 10',
  interval: '1 ponto',
  calculation: 'Média ponderada',
}

export const votingResultsMock: VotingResults = {
  finishedJuryCount: 8,
  totalJuryCount: 12,
  receivedEvaluationCount: 48,
  groupCount: 6,
  ranking: [
    { groupId: 'grupo-aurora', position: '01', name: 'Grupo Aurora', averageScore: 9.25, consultationCount: 2, isProvisional: true },
    { groupId: 'vozes-do-amanha', position: '02', name: 'Vozes do Amanhã', averageScore: 8.88, consultationCount: 1, isProvisional: true },
    { groupId: 'coletivo-prisma', position: '03', name: 'Coletivo Prisma', averageScore: 8.63, consultationCount: 0, isProvisional: true },
    { groupId: 'companhia-movimento', position: '04', name: 'Companhia Movimento', averageScore: 8.25, consultationCount: 1, isProvisional: true },
    { groupId: 'banda-horizonte', position: '05', name: 'Banda Horizonte', averageScore: 8.13, consultationCount: 0, isProvisional: true },
    { groupId: 'nucleo-essencia', position: '06', name: 'Núcleo Essência', averageScore: 7.75, consultationCount: 0, isProvisional: true },
  ],
  juryProgress: [
    { participantId: 'ana', name: 'Ana Martins', profile: 'banca', evaluatedGroupCount: 6, activeGroupCount: 6, isCompleted: true, hasEntered: true, projectName: '' },
    { participantId: 'carlos', name: 'Carlos Lima', profile: 'banca', evaluatedGroupCount: 6, activeGroupCount: 6, isCompleted: true, hasEntered: true, projectName: '' },
    { participantId: 'beatriz', name: 'Beatriz Souza', profile: 'mentores', evaluatedGroupCount: 4, activeGroupCount: 6, isCompleted: false, hasEntered: true, projectName: '' },
    { participantId: 'pedro', name: 'Pedro Alves', profile: 'gestores', evaluatedGroupCount: 2, activeGroupCount: 6, isCompleted: false, hasEntered: true, projectName: 'Projeto Norte' },
  ],
  hiddenJuryCount: 0,
  closingNotice: 'Resultado provisório. Baseado em 2 jurados da banca, 0 mentores e 0 gestores.',
  isProvisional: true,
  baseBancaCount: 2,
  baseMentorCount: 0,
  baseManagerCount: 0,
  bancaMinRaters: 3,
  copilotMinRaters: 2,
  minimumsRelaxed: false,
}
