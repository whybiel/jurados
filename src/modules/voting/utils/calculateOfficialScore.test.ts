import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calculateOfficialScore, type OfficialScoreInput, type OfficialScoreValue } from './calculateOfficialScore.ts'

/** Pesos oficiais: desafio 40, narrativa 30, copilot 20, equipe 10. */
const CRITERIA = [
  { id: 'desafio', weight: 40, profile: 'banca' as const, inputKind: 'score' as const },
  { id: 'narrativa', weight: 30, profile: 'banca' as const, inputKind: 'score' as const },
  { id: 'copilot', weight: 20, profile: 'mentores' as const, inputKind: 'rubric' as const },
  { id: 'equipe', weight: 10, profile: 'mentores' as const, inputKind: 'attendance' as const },
]

interface Sheet {
  id: string
  name: string
  active?: boolean
  desafio: number
  narrativa: number
  copilot: number
  equipe: number
}

function build(
  sheets: Sheet[],
  options?: {
    votingOpen?: boolean
    bancaMinRaters?: number
    copilotMinRaters?: number
    bancaRaters?: number
    mentorRaters?: number
  },
): OfficialScoreInput {
  const bancaRaters = options?.bancaRaters ?? 3
  const mentorRaters = options?.mentorRaters ?? 2
  const active = sheets.filter((sheet) => sheet.active !== false)
  const participants: OfficialScoreInput['participants'] = []
  const evaluations: OfficialScoreInput['evaluations'] = []
  const scores: OfficialScoreValue[] = []

  const pushScore = (evaluationId: string, criterionId: string, score: number) => {
    scores.push({ evaluationId, criterionId, score, abstained: false })
  }

  for (let index = 0; index < bancaRaters; index += 1) {
    const participantId = `banca-${index + 1}`
    participants.push({ id: participantId, profile: 'banca', concluded: true })
    for (const sheet of active) {
      const evaluationId = `${participantId}-${sheet.id}`
      evaluations.push({ id: evaluationId, groupId: sheet.id, participantId })
      pushScore(evaluationId, 'desafio', sheet.desafio)
      pushScore(evaluationId, 'narrativa', sheet.narrativa)
    }
  }

  for (let index = 0; index < mentorRaters; index += 1) {
    const participantId = `mentor-${index + 1}`
    participants.push({ id: participantId, profile: 'mentores', concluded: true })
    for (const sheet of active) {
      const evaluationId = `${participantId}-${sheet.id}`
      evaluations.push({ id: evaluationId, groupId: sheet.id, participantId })
      pushScore(evaluationId, 'copilot', sheet.copilot)
      pushScore(evaluationId, 'equipe', sheet.equipe)
    }
  }

  return {
    groups: sheets.map((sheet) => ({ id: sheet.id, name: sheet.name, isActive: sheet.active !== false })),
    criteria: CRITERIA,
    participants,
    evaluations,
    scores,
    bancaMinRaters: options?.bancaMinRaters ?? 3,
    copilotMinRaters: options?.copilotMinRaters ?? 2,
    votingOpen: options?.votingOpen ?? false,
  }
}

function rankingOf(input: OfficialScoreInput) {
  const result = calculateOfficialScore(input)
  return {
    isProvisional: result.isProvisional,
    baseBancaCount: result.baseBancaCount,
    baseMentorCount: result.baseMentorCount,
    ranking: result.ranking.map((item) => ({
      name: item.name,
      averageScore: item.averageScore,
      isProvisional: item.isProvisional,
    })),
  }
}

const sameBase = {
  desafio: 8,
  narrativa: 8,
  copilot: 8,
  equipe: 8,
}

describe('nota oficial da banca e dos mentores', () => {
  it('aplica os pesos 40, 30, 20 e 10', () => {
    const result = rankingOf(
      build([{ id: 'aurora', name: 'Aurora', desafio: 9, narrativa: 7, copilot: 8, equipe: 6 }]),
    )

    assert.deepEqual(result, {
      isProvisional: false,
      baseBancaCount: 3,
      baseMentorCount: 2,
      ranking: [{ name: 'Aurora', averageScore: 7.9, isProvisional: false }],
    })
  })

  it('empate desempata pelo nome', () => {
    const result = rankingOf(
      build([
        { id: 'prisma', name: 'Prisma', desafio: 9, narrativa: 7, copilot: 8, equipe: 6 },
        { id: 'horizonte', name: 'Horizonte', desafio: 9, narrativa: 9, copilot: 9, equipe: 9 },
        { id: 'essencia', name: 'Essência', ...sameBase },
        { id: 'aurora', name: 'Aurora', desafio: 8, narrativa: 8, copilot: 9, equipe: 6 },
      ]),
    )

    assert.deepEqual(result.ranking, [
      { name: 'Horizonte', averageScore: 9, isProvisional: false },
      { name: 'Aurora', averageScore: 8, isProvisional: false },
      { name: 'Essência', averageScore: 8, isProvisional: false },
      { name: 'Prisma', averageScore: 7.9, isProvisional: false },
    ])
  })

  it('votação aberta mantém o número e marca o ranking como provisório', () => {
    const result = rankingOf(build([{ id: 'aurora', name: 'Aurora', ...sameBase }], { votingOpen: true }))

    assert.equal(result.isProvisional, true)
    assert.equal(result.ranking[0]?.averageScore, 8)
    assert.equal(result.ranking[0]?.isProvisional, true)
  })

  it('jurado da banca que pulou um grupo não entra na média dos grupos que ele viu', () => {
    const input = build([
      { id: 'aurora', name: 'Aurora', ...sameBase },
      { id: 'prisma', name: 'Prisma', ...sameBase },
    ])
    input.participants.push({ id: 'banca-parcial', profile: 'banca', concluded: false })
    input.evaluations.push({ id: 'parcial-aurora', groupId: 'aurora', participantId: 'banca-parcial' })
    input.scores.push(
      { evaluationId: 'parcial-aurora', criterionId: 'desafio', score: 10, abstained: false },
      { evaluationId: 'parcial-aurora', criterionId: 'narrativa', score: 10, abstained: false },
    )

    const result = rankingOf(input)
    assert.equal(result.baseBancaCount, 3)
    assert.deepEqual(
      result.ranking.map((item) => item.averageScore),
      [8, 8],
    )
  })

  it('critério antigo da bancada de líderes não entra na conta', () => {
    const input = build([{ id: 'aurora', name: 'Aurora', ...sameBase }])
    input.criteria = [
      ...input.criteria,
      { id: 'bancada', weight: 15, profile: 'banca', inputKind: 'questions' },
    ]
    input.scores.push({ evaluationId: 'banca-1-aurora', criterionId: 'bancada', score: 2, abstained: false })

    const result = rankingOf(input)
    assert.deepEqual(result.ranking, [{ name: 'Aurora', averageScore: 8, isProvisional: false }])
  })
})

describe('efeitos no número do ranking quando a avaliação ainda não fechou', () => {
  it('banca abaixo do mínimo continua na média e o resultado fica provisório', () => {
    const input = build([{ id: 'aurora', name: 'Aurora', desafio: 6, narrativa: 6, copilot: 10, equipe: 10 }], {
      bancaRaters: 2,
      bancaMinRaters: 3,
    })

    const result = rankingOf(input)
    assert.equal(result.baseBancaCount, 2)
    assert.equal(result.isProvisional, true)
    assert.deepEqual(result.ranking, [{ name: 'Aurora', averageScore: 7.2, isProvisional: true }])
  })

  it('sem nenhum jurado da banca com cobertura total, os 70% da banca entram como zero', () => {
    const input: OfficialScoreInput = {
      groups: [
        { id: 'aurora', name: 'Aurora', isActive: true },
        { id: 'prisma', name: 'Prisma', isActive: true },
      ],
      criteria: CRITERIA,
      participants: [
        { id: 'b1', profile: 'banca', concluded: false },
        { id: 'b2', profile: 'banca', concluded: false },
        { id: 'm1', profile: 'mentores', concluded: true },
        { id: 'm2', profile: 'mentores', concluded: true },
      ],
      evaluations: [
        { id: 'b1-aurora', groupId: 'aurora', participantId: 'b1' },
        { id: 'b2-prisma', groupId: 'prisma', participantId: 'b2' },
        { id: 'm1-aurora', groupId: 'aurora', participantId: 'm1' },
        { id: 'm1-prisma', groupId: 'prisma', participantId: 'm1' },
        { id: 'm2-aurora', groupId: 'aurora', participantId: 'm2' },
        { id: 'm2-prisma', groupId: 'prisma', participantId: 'm2' },
      ],
      scores: [
        { evaluationId: 'b1-aurora', criterionId: 'desafio', score: 8, abstained: false },
        { evaluationId: 'b1-aurora', criterionId: 'narrativa', score: 8, abstained: false },
        { evaluationId: 'b2-prisma', criterionId: 'desafio', score: 8, abstained: false },
        { evaluationId: 'b2-prisma', criterionId: 'narrativa', score: 8, abstained: false },
        { evaluationId: 'm1-aurora', criterionId: 'copilot', score: 9, abstained: false },
        { evaluationId: 'm1-aurora', criterionId: 'equipe', score: 6, abstained: false },
        { evaluationId: 'm1-prisma', criterionId: 'copilot', score: 9, abstained: false },
        { evaluationId: 'm1-prisma', criterionId: 'equipe', score: 6, abstained: false },
        { evaluationId: 'm2-aurora', criterionId: 'copilot', score: 9, abstained: false },
        { evaluationId: 'm2-aurora', criterionId: 'equipe', score: 6, abstained: false },
        { evaluationId: 'm2-prisma', criterionId: 'copilot', score: 9, abstained: false },
        { evaluationId: 'm2-prisma', criterionId: 'equipe', score: 6, abstained: false },
      ],
      bancaMinRaters: 3,
      copilotMinRaters: 2,
      votingOpen: false,
    }

    const result = rankingOf(input)
    assert.equal(result.baseBancaCount, 0)
    assert.equal(result.isProvisional, true)
    assert.deepEqual(result.ranking, [
      { name: 'Aurora', averageScore: 2.4, isProvisional: true },
      { name: 'Prisma', averageScore: 2.4, isProvisional: true },
    ])
  })

  it('mentor que não fechou todos os grupos altera a organização da equipe no resultado final', () => {
    const input = build([
      { id: 'aurora', name: 'Aurora', ...sameBase },
      { id: 'prisma', name: 'Prisma', ...sameBase },
    ])
    input.participants.push({ id: 'mentor-parcial', profile: 'mentores', concluded: false })
    input.evaluations.push({ id: 'mentor-parcial-aurora', groupId: 'aurora', participantId: 'mentor-parcial' })
    input.scores.push(
      { evaluationId: 'mentor-parcial-aurora', criterionId: 'copilot', score: 2, abstained: false },
      { evaluationId: 'mentor-parcial-aurora', criterionId: 'equipe', score: 2, abstained: false },
    )

    const result = rankingOf(input)
    assert.equal(result.isProvisional, false)
    assert.equal(result.baseMentorCount, 2)
    assert.deepEqual(result.ranking, [
      { name: 'Prisma', averageScore: 8, isProvisional: false },
      { name: 'Aurora', averageScore: 7.8, isProvisional: false },
    ])
  })

  it('grupo inativo entra na classificação com nota 0 e segura o resultado como provisório', () => {
    const result = rankingOf(
      build([
        { id: 'alfa', name: 'Ativo Alfa', ...sameBase },
        { id: 'beta', name: 'Ativo Beta', ...sameBase },
        { id: 'inativo', name: 'Inativo', ...sameBase, active: false },
      ]),
    )

    assert.equal(result.isProvisional, true)
    assert.deepEqual(result.ranking, [
      { name: 'Ativo Alfa', averageScore: 8, isProvisional: false },
      { name: 'Ativo Beta', averageScore: 8, isProvisional: false },
      { name: 'Inativo', averageScore: 0, isProvisional: true },
    ])
  })
})

describe('nenhum grupo é beneficiado', () => {
  it('notas iguais produzem a mesma média, qualquer que seja a ordem dos grupos', () => {
    const forward = rankingOf(
      build([
        { id: 'aurora', name: 'Aurora', desafio: 9, narrativa: 7, copilot: 8, equipe: 6 },
        { id: 'prisma', name: 'Prisma', ...sameBase },
      ]),
    )
    const reverse = rankingOf(
      build([
        { id: 'prisma', name: 'Prisma', ...sameBase },
        { id: 'aurora', name: 'Aurora', desafio: 9, narrativa: 7, copilot: 8, equipe: 6 },
      ]),
    )

    assert.equal(forward.ranking.find((item) => item.name === 'Aurora')?.averageScore, 7.9)
    assert.equal(reverse.ranking.find((item) => item.name === 'Aurora')?.averageScore, 7.9)
    assert.equal(forward.ranking.find((item) => item.name === 'Prisma')?.averageScore, 8)
    assert.equal(reverse.ranking.find((item) => item.name === 'Prisma')?.averageScore, 8)
  })

  it('um ponto a mais no critério mais pesado vale mais do que no mais leve', () => {
    const result = rankingOf(
      build([
        { id: 'desafio', name: 'Sobe no desafio', desafio: 9, narrativa: 8, copilot: 8, equipe: 8 },
        { id: 'equipe', name: 'Sobe na equipe', desafio: 8, narrativa: 8, copilot: 8, equipe: 9 },
      ]),
    )

    assert.deepEqual(result.ranking, [
      { name: 'Sobe no desafio', averageScore: 8.4, isProvisional: false },
      { name: 'Sobe na equipe', averageScore: 8.1, isProvisional: false },
    ])
  })

  it('jurado que pulou um grupo não sobe nem derruba os grupos que ele viu', () => {
    const base = build([
      { id: 'aurora', name: 'Aurora', ...sameBase },
      { id: 'prisma', name: 'Prisma', ...sameBase },
    ])
    const high = structuredClone(base)
    high.participants.push({ id: 'banca-parcial', profile: 'banca', concluded: false })
    high.evaluations.push({ id: 'parcial-aurora', groupId: 'aurora', participantId: 'banca-parcial' })
    high.scores.push(
      { evaluationId: 'parcial-aurora', criterionId: 'desafio', score: 10, abstained: false },
      { evaluationId: 'parcial-aurora', criterionId: 'narrativa', score: 10, abstained: false },
    )
    const low = structuredClone(base)
    low.participants.push({ id: 'banca-parcial', profile: 'banca', concluded: false })
    low.evaluations.push({ id: 'parcial-aurora', groupId: 'aurora', participantId: 'banca-parcial' })
    low.scores.push(
      { evaluationId: 'parcial-aurora', criterionId: 'desafio', score: 1, abstained: false },
      { evaluationId: 'parcial-aurora', criterionId: 'narrativa', score: 1, abstained: false },
    )

    assert.deepEqual(
      rankingOf(high).ranking.map((item) => item.averageScore),
      [8, 8],
    )
    assert.deepEqual(
      rankingOf(low).ranking.map((item) => item.averageScore),
      [8, 8],
    )
  })

  it('mentor parcial não usa o Copilot para favorecer um grupo', () => {
    const input = build([
      { id: 'aurora', name: 'Aurora', ...sameBase },
      { id: 'prisma', name: 'Prisma', ...sameBase },
    ])
    input.participants.push({ id: 'mentor-parcial', profile: 'mentores', concluded: false })
    input.evaluations.push({ id: 'mentor-parcial-aurora', groupId: 'aurora', participantId: 'mentor-parcial' })
    input.scores.push(
      { evaluationId: 'mentor-parcial-aurora', criterionId: 'copilot', score: 10, abstained: false },
      { evaluationId: 'mentor-parcial-aurora', criterionId: 'equipe', score: 10, abstained: false },
    )

    const result = rankingOf(input)
    assert.deepEqual(result.ranking, [
      { name: 'Aurora', averageScore: 8.07, isProvisional: false },
      { name: 'Prisma', averageScore: 8, isProvisional: false },
    ])
  })

  it('grupo sem nota da banca não encolhe o denominador para parecer melhor', () => {
    const input = build([
      { id: 'completo', name: 'Completo', desafio: 6, narrativa: 6, copilot: 10, equipe: 10 },
      { id: 'sem', name: 'Sem banca', desafio: 6, narrativa: 6, copilot: 10, equipe: 10 },
    ])
    for (const score of input.scores) {
      const evaluation = input.evaluations.find((item) => item.id === score.evaluationId)
      if (evaluation?.groupId !== 'sem') continue
      if (score.criterionId !== 'desafio' && score.criterionId !== 'narrativa') continue
      score.score = null
      score.abstained = true
    }

    const result = rankingOf(input)
    assert.deepEqual(result.ranking, [
      { name: 'Completo', averageScore: 7.2, isProvisional: false },
      { name: 'Sem banca', averageScore: 3, isProvisional: true },
    ])
  })

  it('abstenção sai da média e não vira zero nem tira o peso do critério', () => {
    const input = build([{ id: 'aurora', name: 'Aurora', desafio: 10, narrativa: 8, copilot: 8, equipe: 8 }], {
      bancaMinRaters: 2,
    })
    const abstained = input.scores.find(
      (score) => score.evaluationId === 'banca-1-aurora' && score.criterionId === 'desafio',
    )
    assert.ok(abstained)
    abstained.score = null
    abstained.abstained = true

    const result = rankingOf(input)
    assert.deepEqual(result.ranking, [{ name: 'Aurora', averageScore: 8.8, isProvisional: false }])
  })
})
