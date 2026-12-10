export type VotingStep = 'configurar' | 'grupos' | 'criterios' | 'compartilhar' | 'resultados'

export const adminPaths = {
  login: '/admin/login',
  votings: '/admin/votacoes',
  votingRoot: (votingId: string) => `/admin/votacoes/${votingId}`,
  votingStep: (votingId: string, step: VotingStep) => `/admin/votacoes/${votingId}/${step}`,
} as const

export const juryPaths = {
  root: (votingSlug: string) => `/jurado/${votingSlug}`,
  identification: (votingSlug: string) => `/jurado/${votingSlug}/identificacao`,
  groups: (votingSlug: string) => `/jurado/${votingSlug}/grupos`,
  guide: (votingSlug: string) => `/jurado/${votingSlug}/como-avaliar`,
  evaluate: (votingSlug: string) => `/jurado/${votingSlug}/avaliar`,
  review: (votingSlug: string) => `/jurado/${votingSlug}/revisao`,
  confirmation: (votingSlug: string) => `/jurado/${votingSlug}/confirmacao`,
  doubts: (votingSlug: string) => `/jurado/${votingSlug}/duvidas`,
} as const
