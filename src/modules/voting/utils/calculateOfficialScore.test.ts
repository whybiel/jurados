import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calculateOfficialScore, type OfficialScoreInput, type OfficialScoreValue } from './calculateOfficialScore.ts'

/** Pesos oficiais: desafio 35, narrativa 25, copilot 15, bancada 15, equipe 10. */
const CRITERIA = [
  { id: 'desafio', weight: 35, profile: 'banca' as const, inputKind: 'score' as const },
  { id: 'narrativa', weight: 25, profile: 'banca' as const, inputKind: 'score' as const },
  { id: 'copilot', weight: 15, profile: 'mentores' as const, inputKind: 'rubric' as const },
  { id: 'bancada', weight: 15, profile: 'gestores' as const, inputKind: 'questions' as const },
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
  /** Uma nota já agregada por líder. Ausente = ninguém da bancada avaliou o grupo. */
  bancada?: number[]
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

  const leaderCount = Math.max(0, ...sheets.map((sheet) => sheet.bancada?.length ?? 0))
  for (let index = 0; index < leaderCount; index += 1) {
    participants.push({ id: `gestor-${index + 1}`, profile: 'gestores', concluded: true })
  }

  for (const sheet of sheets) {
    sheet.bancada?.forEach((score, index) => {
      const participantId = `gestor-${index + 1}`
      const evaluationId = `${participantId}-${sheet.id}`
      evaluations.push({ id: evaluationId, groupId: sheet.id, participantId })
      pushScore(evaluationId, 'bancada', score)
    })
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
    baseManagerCount: result.baseManagerCount,
    ranking: result.ranking.map((item) => ({
      name: item.name,
      averageScore: item.averageScore,
      consultationCount: item.consultationCount,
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

describe('nota oficial com e sem a Bancada de Líderes', () => {
  it('sem avaliação, os 15% saem só daquele grupo', () => {
    const result = rankingOf(
      build([{ id: 'aurora', name: 'Aurora', desafio: 8, narrativa: 8, copilot: 9, equipe: 6 }]),
    )

    assert.deepEqual(result, {
      isProvisional: false,
      baseBancaCount: 3,
      baseMentorCount: 2,
      baseManagerCount: 0,
      ranking: [{ name: 'Aurora', averageScore: 7.94, consultationCount: 0, isProvisional: false }],
    })
  })

  it('com dois líderes, entra a média das notas com peso 15%', () => {
    const result = rankingOf(
      build([{ id: 'prisma', name: 'Prisma', desafio: 8, narrativa: 8, copilot: 9, equipe: 6, bancada: [8, 10] }]),
    )

    assert.deepEqual(result, {
      isProvisional: false,
      baseBancaCount: 3,
      baseMentorCount: 2,
      baseManagerCount: 2,
      ranking: [{ name: 'Prisma', averageScore: 8.1, consultationCount: 2, isProvisional: false }],
    })
  })

  it('a nota gravada das perguntas (10, 8 e 6 com pesos 40, 40 e 20) entra como 8,40', () => {
    const result = rankingOf(build([{ id: 'norte', name: 'Norte', ...sameBase, bancada: [8.4] }]))

    assert.deepEqual(result.ranking, [
      { name: 'Norte', averageScore: 8.06, consultationCount: 1, isProvisional: false },
    ])
  })

  it('não passar pela bancada empata com tirar, na bancada, a mesma média do restante', () => {
    const result = rankingOf(
      build([
        { id: 'alta', name: 'Bancada alta', ...sameBase, bancada: [10] },
        { id: 'igual', name: 'Bancada igual', ...sameBase, bancada: [8] },
        { id: 'sem', name: 'Sem bancada', ...sameBase },
        { id: 'baixa', name: 'Bancada baixa', ...sameBase, bancada: [6] },
      ]),
    )

    assert.equal(result.isProvisional, false)
    assert.deepEqual(result.ranking, [
      { name: 'Bancada alta', averageScore: 8.3, consultationCount: 1, isProvisional: false },
      { name: 'Bancada igual', averageScore: 8, consultationCount: 1, isProvisional: false },
      { name: 'Sem bancada', averageScore: 8, consultationCount: 0, isProvisional: false },
      { name: 'Bancada baixa', averageScore: 7.7, consultationCount: 1, isProvisional: false },
    ])
  })

  it('no ranking fechado, grupo sem bancada fica à frente de grupo melhor no resto com nota baixa na bancada', () => {
    const result = rankingOf(
      build([
        { id: 'aurora', name: 'Aurora', desafio: 8, narrativa: 8, copilot: 9, equipe: 6 },
        { id: 'prisma', name: 'Prisma', desafio: 8, narrativa: 8, copilot: 9, equipe: 6, bancada: [8, 10] },
        { id: 'horizonte', name: 'Horizonte', desafio: 9, narrativa: 9, copilot: 9, equipe: 9, bancada: [2] },
        { id: 'essencia', name: 'Essência', ...sameBase },
      ]),
    )

    assert.equal(result.isProvisional, false)
    assert.equal(result.baseBancaCount, 3)
    assert.equal(result.baseMentorCount, 2)
    assert.equal(result.baseManagerCount, 2)
    assert.deepEqual(result.ranking, [
      { name: 'Prisma', averageScore: 8.1, consultationCount: 2, isProvisional: false },
      { name: 'Essência', averageScore: 8, consultationCount: 0, isProvisional: false },
      { name: 'Horizonte', averageScore: 7.95, consultationCount: 1, isProvisional: false },
      { name: 'Aurora', averageScore: 7.94, consultationCount: 0, isProvisional: false },
    ])
  })

  it('votação aberta mantém o mesmo número e marca o ranking como provisório', () => {
    const result = rankingOf(
      build([{ id: 'aurora', name: 'Aurora', ...sameBase }], { votingOpen: true }),
    )

    assert.equal(result.isProvisional, true)
    assert.equal(result.ranking[0]?.averageScore, 8)
    assert.equal(result.ranking[0]?.isProvisional, true)
  })

  it('abstenção não conta; se todos se abstêm, os 15% saem da conta', () => {
    const input = build([{ id: 'aurora', name: 'Aurora', ...sameBase, bancada: [6] }])
    const leaderVisit = input.evaluations.find((item) => item.participantId === 'gestor-1')
    assert.ok(leaderVisit)
    const leaderScore = input.scores.find((item) => item.evaluationId === leaderVisit.id)
    assert.ok(leaderScore)
    leaderScore.score = null
    leaderScore.abstained = true

    const result = rankingOf(input)
    assert.deepEqual(result.ranking, [
      { name: 'Aurora', averageScore: 8, consultationCount: 0, isProvisional: false },
    ])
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
    assert.deepEqual(result.ranking, [
      { name: 'Aurora', averageScore: 7.18, consultationCount: 0, isProvisional: true },
    ])
  })

  it('sem nenhum jurado da banca com cobertura total, os 60% da banca entram como zero', () => {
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
      { name: 'Aurora', averageScore: 2.29, consultationCount: 0, isProvisional: true },
      { name: 'Prisma', averageScore: 2.29, consultationCount: 0, isProvisional: true },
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
      { name: 'Prisma', averageScore: 8, consultationCount: 0, isProvisional: false },
      { name: 'Aurora', averageScore: 7.76, consultationCount: 0, isProvisional: false },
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
      { name: 'Ativo Alfa', averageScore: 8, consultationCount: 0, isProvisional: false },
      { name: 'Ativo Beta', averageScore: 8, consultationCount: 0, isProvisional: false },
      { name: 'Inativo', averageScore: 0, consultationCount: 0, isProvisional: true },
    ])
  })
})
