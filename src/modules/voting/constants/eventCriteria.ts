import { normalizePersonName } from '../utils/personName'

interface CanonicalCriterion {
  name: string
  description: string
  weight: number
  rank: number
  aliases: string[]
}

/** Enunciados e pesos oficiais. O apelido antigo cobre o que ainda está gravado no banco. */
const CANONICAL_CRITERIA: CanonicalCriterion[] = [
  {
    name: 'Cumprimento do Desafio',
    description:
      'O vídeo apresentou os 05 projetos, explicando seus objetivos e demonstrando o valor e o impacto para a Aché?',
    weight: 40,
    rank: 1,
    aliases: ['cumprimento do desafio', 'valor e impacto'],
  },
  {
    name: 'Abrangência e Criatividade da Narrativa',
    description:
      'Os projetos foram conectados em uma narrativa única, criativa e envolvente, com informações claras e bem organizadas?',
    weight: 30,
    rank: 2,
    aliases: ['abrangencia e criatividade da narrativa', 'comunicacao'],
  },
  {
    name: 'Uso do Microsoft Copilot',
    description:
      'A equipe utilizou o Copilot na construção do vídeo, demonstrando qualidade dos prompts e aproveitamento dos recursos da ferramenta.',
    weight: 20,
    rank: 3,
    aliases: ['uso do microsoft copilot', 'uso do copilot'],
  },
  {
    name: 'Organização da Equipe',
    description: 'A equipe distribuiu as atividades, colaborou durante a execução e organizou o trabalho para cumprir o desafio?',
    weight: 10,
    rank: 4,
    aliases: ['organizacao da equipe', 'trabalho em equipe'],
  },
]

const RETIRED_CRITERION_ALIASES = ['interacao com a bancada', 'integracao com os lider']

export function isRetiredCriterionName(name: string): boolean {
  const key = normalizePersonName(name)
  return RETIRED_CRITERION_ALIASES.some((alias) => key.startsWith(alias))
}

function canonicalCriterionFor(name: string): CanonicalCriterion | null {
  const key = normalizePersonName(name)
  return CANONICAL_CRITERIA.find((criterion) => criterion.aliases.some((alias) => key.startsWith(alias))) ?? null
}

export function applyCanonicalCriterion<T extends { name: string; description: string; weight: number }>(criterion: T): T {
  const canonical = canonicalCriterionFor(criterion.name)
  if (!canonical) return criterion
  return {
    ...criterion,
    name: canonical.name,
    description: canonical.description,
    weight: canonical.weight,
  }
}

export function orderCriteria<T extends { name: string }>(criteria: T[]): T[] {
  return [...criteria].sort((left, right) => {
    const leftRank = canonicalCriterionFor(left.name)?.rank ?? Number.MAX_SAFE_INTEGER
    const rightRank = canonicalCriterionFor(right.name)?.rank ?? Number.MAX_SAFE_INTEGER
    return leftRank - rightRank
  })
}
