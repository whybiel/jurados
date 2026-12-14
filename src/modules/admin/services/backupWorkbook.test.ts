import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import ExcelJS from 'exceljs'
import { backupFileName, buildBackupWorkbook, type BackupWorkbookInput } from './backupWorkbook.ts'

function sample(filled: boolean): BackupWorkbookInput {
  return {
    votingName: 'Promptathon 2026',
    votingOpen: false,
    filled,
    bancaMinRaters: 3,
    copilotMinRaters: 2,
    groups: [
      { id: 'aurora', name: 'Aurora' },
      { id: 'prisma', name: 'Prisma' },
    ],
    bancaCriteria: [
      { id: 'desafio', name: 'Cumprimento do Desafio', weight: 35 },
      { id: 'narrativa', name: 'Narrativa', weight: 25 },
    ],
    copilotQuestions: [
      { key: 'objetivo', label: 'O prompt tinha um objetivo claro?' },
      { key: 'iteracao', label: 'Houve iteração e refinamento com o Copilot?' },
    ],
    copilotWeight: 15,
    teamCriterion: { id: 'equipe', name: 'Organização da Equipe', weight: 10 },
    leaderQuestions: [
      { key: 'q1', label: 'Entendeu o problema?', weight: 40 },
      { key: 'q2', label: 'Incorporou as orientações?', weight: 40 },
      { key: 'q3', label: 'Postura profissional?', weight: 20 },
    ],
    leaderWeight: 15,
    banca: [{ id: 'ana', name: 'Ana Martins' }],
    mentors: [{ id: 'bia', name: 'Bia Souza' }],
    leaders: [{ id: 'lia', name: 'Lia Costa' }],
    bancaScores: [
      { personId: 'ana', groupId: 'aurora', key: 'desafio', score: 8 },
      { personId: 'ana', groupId: 'aurora', key: 'narrativa', score: 9 },
      { personId: 'ana', groupId: 'prisma', key: 'desafio', score: 7 },
      { personId: 'ana', groupId: 'prisma', key: 'narrativa', score: 7 },
    ],
    copilotItems: [
      { personId: 'bia', groupId: 'aurora', key: 'objetivo', score: 10 },
      { personId: 'bia', groupId: 'aurora', key: 'contexto', score: 8 },
      { personId: 'bia', groupId: 'aurora', key: 'iteracao', score: 6 },
    ],
    copilotAggregates: [{ personId: 'bia', groupId: 'aurora', score: 8, itemKeys: ['objetivo', 'contexto', 'iteracao'] }],
    teamScores: [{ personId: 'bia', groupId: 'aurora', key: 'equipe', score: 6 }],
    leaderItems: [
      { personId: 'lia', groupId: 'prisma', key: 'q1', score: 10 },
      { personId: 'lia', groupId: 'prisma', key: 'q2', score: 8 },
      { personId: 'lia', groupId: 'prisma', key: 'q3', score: 6 },
    ],
    leaderAggregates: [{ personId: 'lia', groupId: 'prisma', score: 8.4, itemKeys: ['q1', 'q2', 'q3'] }],
  }
}

async function load(bytes: Uint8Array) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  return workbook
}

function formulaOf(workbook: ExcelJS.Workbook, sheetName: string, address: string) {
  const cell = workbook.getWorksheet(sheetName)?.getCell(address)
  const value = cell?.value
  assert.ok(value && typeof value === 'object' && 'formula' in value)
  return value.formula
}

describe('planilha de reserva', () => {
  it('gera as quatro abas com fórmulas de média, nota e classificação', async () => {
    const workbook = await load(await buildBackupWorkbook(sample(false)))

    assert.deepEqual(workbook.worksheets.map((sheet) => sheet.name), [
      'Banca',
      'Mentores',
      'Bancada de Líderes',
      'Resultado',
    ])
    assert.match(formulaOf(workbook, 'Banca', 'E5'), /COUNTIFS/)
    assert.match(formulaOf(workbook, 'Mentores', 'F5'), /AVERAGE/)
    assert.match(formulaOf(workbook, 'Bancada de Líderes', 'F5'), /40/)
    assert.match(formulaOf(workbook, 'Resultado', 'J12'), /ROUND/)
    assert.match(formulaOf(workbook, 'Resultado', 'O12'), /INDEX/)
    assert.equal(workbook.getWorksheet('Banca')?.getCell('B5').value, 'Jurado 1')
    assert.equal(workbook.getWorksheet('Banca')?.getCell('C5').value, null)
    assert.equal(backupFileName('Promptathon 2026', false), 'plano-b-promptathon-2026-em-branco.xlsx')
  })

  it('preenche as notas e repete a média antiga do Copilot quando havia mais perguntas', async () => {
    const workbook = await load(await buildBackupWorkbook(sample(true)))
    const banca = workbook.getWorksheet('Banca')
    const mentors = workbook.getWorksheet('Mentores')
    const leaders = workbook.getWorksheet('Bancada de Líderes')

    assert.equal(banca?.getCell('A5').value, 'Aurora')
    assert.equal(banca?.getCell('B5').value, 'Ana Martins')
    assert.equal(banca?.getCell('C5').value, 8)
    assert.equal(banca?.getCell('D5').value, 9)
    assert.equal(mentors?.getCell('C5').value, 8)
    assert.equal(mentors?.getCell('D5').value, 8)
    assert.equal(mentors?.getCell('E5').value, 6)
    assert.equal(leaders?.getCell('C6').value, 10)
    assert.equal(leaders?.getCell('D6').value, 8)
    assert.equal(leaders?.getCell('E6').value, 6)
    assert.equal(workbook.getWorksheet('Resultado')?.getCell('U4').value, 35)
    assert.equal(workbook.getWorksheet('Resultado')?.getCell('B5').value, 'NÃO')
  })
})
