import ExcelJS from 'exceljs'

const FIRST_DATA_ROW = 5
const FORMULA_LAST_ROW = 400
const RESULT_HEADER_ROW = 11
const RESULT_FIRST_ROW = 12
const INPUT_FILL = 'FFFFF4CC'
const FORMULA_FILL = 'FFF4F4F5'
const HEADER_FILL = 'FFFF0078'
const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export interface BackupPerson {
  id: string
  name: string
}

export interface BackupCriterion {
  id: string
  name: string
  weight: number
}

export interface BackupQuestion {
  key: string
  label: string
  weight?: number
}

export interface BackupMark {
  personId: string
  groupId: string
  key: string
  score: number | null
}

export interface BackupAggregate {
  personId: string
  groupId: string
  score: number | null
  itemKeys: string[]
}

export interface BackupWorkbookInput {
  votingName: string
  votingOpen: boolean
  filled: boolean
  bancaMinRaters: number
  copilotMinRaters: number
  groups: { id: string; name: string }[]
  bancaCriteria: BackupCriterion[]
  copilotQuestions: BackupQuestion[]
  copilotWeight: number
  teamCriterion: BackupCriterion
  leaderQuestions: BackupQuestion[]
  leaderWeight: number
  banca: BackupPerson[]
  mentors: BackupPerson[]
  leaders: BackupPerson[]
  bancaScores: BackupMark[]
  copilotItems: BackupMark[]
  copilotAggregates: BackupAggregate[]
  teamScores: BackupMark[]
  leaderItems: BackupMark[]
  leaderAggregates: BackupAggregate[]
}

interface RosterRow {
  groupId: string
  groupName: string
  personId: string
  personName: string
}

export function backupFileName(votingName: string, filled: boolean): string {
  const slug = votingName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `plano-b-${slug || 'votacao'}-${filled ? 'com-notas' : 'em-branco'}.xlsx`
}

export async function buildBackupWorkbook(input: BackupWorkbookInput): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Jurados Dadoteca'
  workbook.calcProperties.fullCalcOnLoad = true

  const bancaColumns = buildProfileSheet(workbook, {
    title: 'Banca',
    sheetName: 'Banca',
    personHeader: 'Jurado',
    blankLabel: 'Jurado',
    blankSlots: 8,
    people: input.banca,
    groups: input.groups,
    filled: input.filled,
    scoreHeaders: input.bancaCriteria.map((criterion) => `${criterion.name} (${criterion.weight}%)`),
    instruction:
      'Notas de 1 a 10 nas células amarelas. O nome do jurado precisa ser idêntico em todos os grupos. Só entra na média quem preencheu todos os critérios em todos os grupos.',
    valuesFor: (row) =>
      input.filled
        ? input.bancaCriteria.map((criterion) => lookup(input.bancaScores, row.personId, row.groupId, criterion.id))
        : input.bancaCriteria.map(() => null),
    extraFormulas: () => [],
    coverageColumns: (letters) => letters,
  })

  const mentorQuestionCount = input.copilotQuestions.length
  const mentorColumns = buildProfileSheet(workbook, {
    title: 'Mentores',
    sheetName: 'Mentores',
    personHeader: 'Mentor',
    blankLabel: 'Mentor',
    blankSlots: 6,
    people: input.mentors,
    groups: input.groups,
    filled: input.filled,
    scoreHeaders: [
      ...input.copilotQuestions.map((question) => question.label),
      `${input.teamCriterion.name} (${input.teamCriterion.weight}%)`,
    ],
    instruction:
      'Duas perguntas do Copilot e uma de Organização da Equipe. A média do Copilot é a média das duas. Ela só entra se o mentor respondeu as duas em todos os grupos. Organização entra com qualquer nota daquele grupo.',
    valuesFor: (row) => {
      if (!input.filled) return input.copilotQuestions.map(() => null).concat(null)
      const copilot = questionValues(
        input.copilotQuestions.map((question) => question.key),
        input.copilotItems,
        input.copilotAggregates,
        row.personId,
        row.groupId,
      )
      const team = lookup(input.teamScores, row.personId, row.groupId, input.teamCriterion.id)
      return [...copilot, team]
    },
    extraFormulas: (letters) => {
      const questionLetters = letters.slice(0, mentorQuestionCount)
      const span = `${questionLetters[0]}{row}:${questionLetters[questionLetters.length - 1]}{row}`
      return [
        {
          header: 'Média do Copilot',
          formula: (row) => `IF(COUNT(${span.replaceAll('{row}', String(row))})<${mentorQuestionCount},"",AVERAGE(${span.replaceAll('{row}', String(row))}))`,
        },
      ]
    },
    coverageColumns: (letters) => letters.slice(0, mentorQuestionCount),
  })

  const leaderColumns = buildProfileSheet(workbook, {
    title: 'Bancada de Líderes',
    sheetName: 'Bancada de Líderes',
    personHeader: 'Líder',
    blankLabel: 'Líder',
    blankSlots: 8,
    people: input.leaders,
    groups: input.groups,
    filled: input.filled,
    scoreHeaders: input.leaderQuestions.map((question) => {
      const weight = question.weight ?? 0
      return weight > 0 ? `${question.label} (${weight}%)` : question.label
    }),
    instruction:
      'Preencha só os grupos que o líder acompanhou. A nota usa o peso de cada pergunta. Grupo sem líder não é punido: esses 15% saem da conta só daquele grupo.',
    valuesFor: (row) =>
      input.filled
        ? questionValues(
            input.leaderQuestions.map((question) => question.key),
            input.leaderItems,
            input.leaderAggregates,
            row.personId,
            row.groupId,
          )
        : input.leaderQuestions.map(() => null),
    extraFormulas: (letters) => {
      const weights = input.leaderQuestions.map((question) => question.weight ?? 0)
      const total = weights.reduce((sum, weight) => sum + weight, 0) || 1
      const weighted = letters
        .map((letter, index) => `${letter}{row}*${weights[index] ?? 0}`)
        .join('+')
      const span = `${letters[0]}{row}:${letters[letters.length - 1]}{row}`
      return [
        {
          header: `Nota da bancada (${input.leaderWeight}%)`,
          formula: (row) => {
            const currentSpan = span.replaceAll('{row}', String(row))
            const currentWeighted = weighted.replaceAll('{row}', String(row))
            return `IF(COUNT(${currentSpan})<${letters.length},"",(${currentWeighted})/${total})`
          },
        },
      ]
    },
    coverageColumns: () => [],
  })

  buildResultSheet(workbook, input, {
    bancaScoreLetters: bancaColumns.scoreLetters,
    bancaCoverageLetter: bancaColumns.coverageLetter,
    mentorAverageLetter: mentorColumns.extraLetters[0] ?? 'F',
    mentorCoverageLetter: mentorColumns.coverageLetter,
    mentorTeamLetter: mentorColumns.scoreLetters[mentorQuestionCount] ?? 'E',
    leaderNoteLetter: leaderColumns.extraLetters[0] ?? 'F',
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(buffer)
}

export const BACKUP_MIME = MIME

function columnName(index: number): string {
  let current = index
  let name = ''
  while (current > 0) {
    const remainder = (current - 1) % 26
    name = String.fromCharCode(65 + remainder) + name
    current = Math.floor((current - 1) / 26)
  }
  return name
}

function lookup(marks: BackupMark[], personId: string, groupId: string, key: string): number | null {
  if (!personId) return null
  const found = marks.find((mark) => mark.personId === personId && mark.groupId === groupId && mark.key === key)
  return found?.score ?? null
}

function questionValues(
  keys: string[],
  items: BackupMark[],
  aggregates: BackupAggregate[],
  personId: string,
  groupId: string,
): (number | null)[] {
  if (!personId) return keys.map(() => null)
  const mine = items.filter((item) => item.personId === personId && item.groupId === groupId && item.score != null)
  const byKey = new Map(mine.map((item) => [item.key, item.score]))
  const hasEvery = keys.every((key) => byKey.has(key))
  const onlyThese = mine.every((item) => keys.includes(item.key))
  if (hasEvery && onlyThese) return keys.map((key) => byKey.get(key) ?? null)

  const aggregate = aggregates.find((item) => item.personId === personId && item.groupId === groupId && item.score != null)
  if (aggregate?.score != null) return keys.map(() => aggregate.score)
  return keys.map((key) => byKey.get(key) ?? null)
}

function rosterFor(
  groups: BackupWorkbookInput['groups'],
  people: BackupPerson[],
  filled: boolean,
  blankLabel: string,
  blankSlots: number,
): RosterRow[] {
  const source =
    filled && people.length > 0
      ? uniqueNames(people)
      : Array.from({ length: blankSlots }, (_, index) => ({ id: '', name: `${blankLabel} ${index + 1}` }))

  return groups.flatMap((group) =>
    source.map((person) => ({
      groupId: group.id,
      groupName: group.name,
      personId: person.id,
      personName: person.name,
    })),
  )
}

function uniqueNames(people: BackupPerson[]): BackupPerson[] {
  const seen = new Map<string, number>()
  return people.map((person) => {
    const count = seen.get(person.name) ?? 0
    seen.set(person.name, count + 1)
    return count === 0 ? person : { ...person, name: `${person.name} (${count + 1})` }
  })
}

interface BuiltColumns {
  scoreLetters: string[]
  extraLetters: string[]
  coverageLetter: string
}

function buildProfileSheet(
  workbook: ExcelJS.Workbook,
  options: {
    title: string
    sheetName: string
    personHeader: string
    blankLabel: string
    blankSlots: number
    people: BackupPerson[]
    groups: BackupWorkbookInput['groups']
    filled: boolean
    scoreHeaders: string[]
    instruction: string
    valuesFor: (row: RosterRow) => (number | null)[]
    extraFormulas: (scoreLetters: string[]) => { header: string; formula: (row: number) => string }[]
    coverageColumns: (scoreLetters: string[]) => string[]
  },
): BuiltColumns {
  const sheet = workbook.addWorksheet(options.sheetName)
  const rows = rosterFor(options.groups, options.people, options.filled, options.blankLabel, options.blankSlots)
  const scoreLetters = options.scoreHeaders.map((_, index) => columnName(index + 3))
  const extras = options.extraFormulas(scoreLetters)
  const extraLetters = extras.map((_, index) => columnName(scoreLetters.length + 3 + index))
  const coverageLetter = columnName(scoreLetters.length + extras.length + 3)
  const coverageSources = options.coverageColumns(scoreLetters)
  const lastLetter = coverageSources.length > 0 ? coverageLetter : (extraLetters.at(-1) ?? scoreLetters.at(-1) ?? 'B')

  sheet.mergeCells(`A1:${lastLetter}1`)
  sheet.mergeCells(`A2:${lastLetter}2`)
  const title = sheet.getCell('A1')
  title.value = options.title
  title.font = { bold: true, size: 16, color: { argb: 'FF1A1A1A' }, name: 'Calibri' }
  const note = sheet.getCell('A2')
  note.value = options.instruction
  note.alignment = { wrapText: true, vertical: 'middle' }
  note.font = { size: 11, name: 'Calibri', color: { argb: 'FF4B5563' } }
  sheet.getRow(1).height = 24
  sheet.getRow(2).height = 48

  const headers = [ 'Grupo', options.personHeader, ...options.scoreHeaders, ...extras.map((item) => item.header) ]
  if (coverageSources.length > 0) headers.push('Entra na média')
  headers.forEach((header, index) => {
    const cell = sheet.getCell(4, index + 1)
    cell.value = header
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri', size: 11 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    cell.alignment = { wrapText: true, vertical: 'middle' }
  })
  sheet.getRow(4).height = 32
  sheet.views = [{ state: 'frozen', ySplit: 4 }]
  sheet.getColumn(1).width = 28
  sheet.getColumn(2).width = 24
  for (let index = 3; index <= headers.length; index += 1) sheet.getColumn(index).width = 28

  rows.forEach((row, index) => {
    const excelRow = FIRST_DATA_ROW + index
    writeInput(sheet, excelRow, 1, row.groupName)
    writeInput(sheet, excelRow, 2, row.personName)
    options.valuesFor(row).forEach((score, scoreIndex) => {
      writeInput(sheet, excelRow, scoreIndex + 3, score)
    })
    extras.forEach((extra, extraIndex) => {
      writeFormula(sheet, excelRow, scoreLetters.length + 3 + extraIndex, extra.formula(excelRow))
    })
    if (coverageSources.length > 0) {
      writeFormula(sheet, excelRow, scoreLetters.length + extras.length + 3, coverageFormula(excelRow, coverageSources))
    }
  })

  return { scoreLetters, extraLetters, coverageLetter }
}

function coverageFormula(row: number, letters: string[]): string {
  const span = `${letters[0]}${row}:${letters[letters.length - 1]}${row}`
  const checks = letters.map((letter) => `$${letter}$${FIRST_DATA_ROW}:$${letter}$${FORMULA_LAST_ROW},">=1"`).join(',')
  return `IF(OR(B${row}="",COUNT(${span})<${letters.length}),0,IF(COUNTIFS($B$${FIRST_DATA_ROW}:$B$${FORMULA_LAST_ROW},B${row},${checks})>=Resultado!$B$6,1,0))`
}

function writeInput(sheet: ExcelJS.Worksheet, row: number, column: number, value: string | number | null) {
  const cell = sheet.getCell(row, column)
  cell.value = value == null || value === '' ? null : value
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: INPUT_FILL } }
  cell.font = { name: 'Calibri', size: 11 }
  if (typeof value === 'number') cell.numFmt = '0.00'
}

function writeFormula(sheet: ExcelJS.Worksheet, row: number, column: number, formula: string, numFmt = '0.00') {
  const cell = sheet.getCell(row, column)
  cell.value = { formula }
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FORMULA_FILL } }
  cell.font = { name: 'Calibri', size: 11 }
  if (numFmt) cell.numFmt = numFmt
}

function buildResultSheet(
  workbook: ExcelJS.Workbook,
  input: BackupWorkbookInput,
  refs: {
    bancaScoreLetters: string[]
    bancaCoverageLetter: string
    mentorAverageLetter: string
    mentorCoverageLetter: string
    mentorTeamLetter: string
    leaderNoteLetter: string
  },
) {
  const sheet = workbook.addWorksheet('Resultado')
  const weights = [
    ...input.bancaCriteria.map((criterion) => ({ name: criterion.name, weight: criterion.weight })),
    { name: 'Uso do Microsoft Copilot', weight: input.copilotWeight },
    { name: input.teamCriterion.name, weight: input.teamCriterion.weight },
    { name: 'Interação com a Bancada de Líderes', weight: input.leaderWeight },
  ]

  sheet.mergeCells('A1:L1')
  sheet.mergeCells('A2:L2')
  sheet.getCell('A1').value = `Resultado — ${input.votingName}`
  sheet.getCell('A1').font = { bold: true, size: 16, name: 'Calibri' }
  sheet.getCell('A2').value =
    'As células cinza se calculam sozinhas no Excel ou no Google Planilhas. Amarelas podem ser editadas. Se a fórmula não rodar: some cada média vezes o peso e divida pela soma dos pesos. Sem líder naquele grupo, tire o peso da bancada da soma e da conta. Banca e Copilot usam só quem preencheu todos os grupos. Organização é a média de quem preencheu o grupo. Abaixo do mínimo, a nota aparece e o resultado fica provisório. Empate desempata pelo nome.'
  sheet.getCell('A2').alignment = { wrapText: true, vertical: 'middle' }
  sheet.getRow(2).height = 72

  labelInput(sheet, 3, 'Mínimo da banca', input.bancaMinRaters)
  labelInput(sheet, 4, 'Mínimo do Copilot', input.copilotMinRaters)
  labelInput(sheet, 5, 'Votação aberta (SIM ou NÃO)', input.votingOpen ? 'SIM' : 'NÃO')
  sheet.getCell('A6').value = 'Grupos na disputa'
  sheet.getCell('B6').value = { formula: `COUNTA(A${RESULT_FIRST_ROW}:A40)` }
  sheet.getCell('B6').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FORMULA_FILL } }
  sheet.getCell('A7').value = 'Situação'
  sheet.getCell('T3').value = 'Pesos'
  sheet.getCell('T3').font = { bold: true, name: 'Calibri' }
  weights.forEach((item, index) => {
    sheet.getCell(4 + index, 20).value = item.name
    writeInput(sheet, 4 + index, 21, item.weight)
  })

  const bancaAverageLetters = input.bancaCriteria.map((_, index) => columnName(2 + index))
  const qtdBancaLetter = columnName(2 + input.bancaCriteria.length)
  const copilotLetter = columnName(3 + input.bancaCriteria.length)
  const qtdCopilotLetter = columnName(4 + input.bancaCriteria.length)
  const teamLetter = columnName(5 + input.bancaCriteria.length)
  const leaderLetter = columnName(6 + input.bancaCriteria.length)
  const consultasLetter = columnName(7 + input.bancaCriteria.length)
  const notaLetter = columnName(8 + input.bancaCriteria.length)
  const provisionalLetter = columnName(9 + input.bancaCriteria.length)
  const positionLetter = columnName(10 + input.bancaCriteria.length)
  const headers = [
    'Grupo',
    ...input.bancaCriteria.map((criterion) => `Média ${criterion.name}`),
    'Jurados da banca',
    'Média do Copilot',
    'Mentores do Copilot',
    `Média ${input.teamCriterion.name}`,
    'Média da Bancada',
    'Consultas',
    'Nota final',
    'Provisório',
    'Posição',
  ]
  headers.forEach((header, index) => {
    const cell = sheet.getCell(RESULT_HEADER_ROW, index + 1)
    cell.value = header
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri' }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    cell.alignment = { wrapText: true, vertical: 'middle' }
  })
  sheet.getRow(RESULT_HEADER_ROW).height = 32

  const lastGroupRow = RESULT_FIRST_ROW + Math.max(input.groups.length, 1) - 1
  const nameRange = `$A$${RESULT_FIRST_ROW}:$A$${lastGroupRow}`
  const notaRange = `$${notaLetter}$${RESULT_FIRST_ROW}:$${notaLetter}$${lastGroupRow}`
  const positionRange = `$${positionLetter}$${RESULT_FIRST_ROW}:$${positionLetter}$${lastGroupRow}`

  input.groups.forEach((group, index) => {
    const row = RESULT_FIRST_ROW + index
    writeInput(sheet, row, 1, group.name)
    input.bancaCriteria.forEach((_, criterionIndex) => {
      const source = refs.bancaScoreLetters[criterionIndex] ?? 'C'
      writeFormula(
        sheet,
        row,
        2 + criterionIndex,
        averageIfCovered('Banca', source, refs.bancaCoverageLetter, `A${row}`),
      )
    })
    writeFormula(sheet, row, columnIndex(qtdBancaLetter), countCovered('Banca', refs.bancaCoverageLetter, `A${row}`))
    writeFormula(
      sheet,
      row,
      columnIndex(copilotLetter),
      averageIfCovered('Mentores', refs.mentorAverageLetter, refs.mentorCoverageLetter, `A${row}`),
    )
    writeFormula(
      sheet,
      row,
      columnIndex(qtdCopilotLetter),
      countCovered('Mentores', refs.mentorCoverageLetter, `A${row}`),
    )
    writeFormula(sheet, row, columnIndex(teamLetter), averageIfPresent('Mentores', refs.mentorTeamLetter, `A${row}`))
    writeFormula(
      sheet,
      row,
      columnIndex(leaderLetter),
      averageIfPresent("'Bancada de Líderes'", refs.leaderNoteLetter, `A${row}`, true),
    )
    writeFormula(
      sheet,
      row,
      columnIndex(consultasLetter),
      `COUNTIFS('Bancada de Líderes'!A:A,A${row},'Bancada de Líderes'!${refs.leaderNoteLetter}:${refs.leaderNoteLetter},">=1")`,
    )

    const weightRef = (offset: number) => `$U$${4 + offset}`
    const bancaSum = input.bancaCriteria
      .map((_, criterionIndex) => `${bancaAverageLetters[criterionIndex]}${row}*${weightRef(criterionIndex)}`)
      .join('+')
    const copilotWeightRef = weightRef(input.bancaCriteria.length)
    const teamWeightRef = weightRef(input.bancaCriteria.length + 1)
    const leaderWeightRef = weightRef(input.bancaCriteria.length + 2)
    const numerator = `${bancaSum}+${copilotLetter}${row}*${copilotWeightRef}+${teamLetter}${row}*${teamWeightRef}+IF(${consultasLetter}${row}>=1,${leaderLetter}${row}*${leaderWeightRef},0)`
    const denominator = input.bancaCriteria
      .map((_, criterionIndex) => weightRef(criterionIndex))
      .concat([copilotWeightRef, teamWeightRef, `IF(${consultasLetter}${row}>=1,${leaderWeightRef},0)`])
      .join('+')
    writeFormula(sheet, row, columnIndex(notaLetter), `IF((${denominator})=0,0,ROUND((${numerator})/(${denominator}),2))`)
    writeFormula(
      sheet,
      row,
      columnIndex(provisionalLetter),
      `IF(OR($B$5="SIM",${qtdBancaLetter}${row}<$B$3,${qtdCopilotLetter}${row}<$B$4,COUNTIFS(Mentores!A:A,A${row},Mentores!${refs.mentorTeamLetter}:${refs.mentorTeamLetter},">=1")=0),"Sim","Não")`,
      '@',
    )
    writeFormula(
      sheet,
      row,
      columnIndex(positionLetter),
      `COUNTIF(${notaRange},">"&${notaLetter}${row})+COUNTIFS(${notaRange},${notaLetter}${row},${nameRange},"<"&A${row})+1`,
      '0',
    )
  })

  const situationLast = input.groups.length > 0 ? lastGroupRow : RESULT_FIRST_ROW
  sheet.getCell('B7').value = {
    formula: `IF(COUNTIF(${provisionalLetter}${RESULT_FIRST_ROW}:${provisionalLetter}${situationLast},"Sim")>0,"Resultado provisório","Resultado final")`,
  }
  sheet.getCell('B7').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FORMULA_FILL } }

  sheet.getCell('N10').value = 'Classificação'
  sheet.getCell('N10').font = { bold: true, size: 14, name: 'Calibri' }
  ;['Posição', 'Grupo', 'Nota', 'Consultas', 'Provisório'].forEach((header, index) => {
    const cell = sheet.getCell(RESULT_HEADER_ROW, 14 + index)
    cell.value = header
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri' }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
  })

  input.groups.forEach((_, index) => {
    const row = RESULT_FIRST_ROW + index
    const place = index + 1
    writeFormula(sheet, row, 14, `IF(COUNTIF(${positionRange},${place})=0,"",${place})`, '0')
    writeFormula(sheet, row, 15, `IF(N${row}="","",INDEX(${nameRange},MATCH(N${row},${positionRange},0)))`)
    writeFormula(sheet, row, 16, `IF(N${row}="","",INDEX(${notaRange},MATCH(N${row},${positionRange},0)))`)
    writeFormula(
      sheet,
      row,
      17,
      `IF(N${row}="","",INDEX($${consultasLetter}$${RESULT_FIRST_ROW}:$${consultasLetter}$${lastGroupRow},MATCH(N${row},${positionRange},0)))`,
    )
    writeFormula(
      sheet,
      row,
      18,
      `IF(N${row}="","",INDEX($${provisionalLetter}$${RESULT_FIRST_ROW}:$${provisionalLetter}$${lastGroupRow},MATCH(N${row},${positionRange},0)))`,
    )
  })

  sheet.getColumn(1).width = 32
  sheet.getColumn(2).width = 22
  for (let index = 3; index <= headers.length; index += 1) sheet.getColumn(index).width = 22
  sheet.getColumn(14).width = 12
  sheet.getColumn(15).width = 28
  sheet.getColumn(20).width = 42
  sheet.getColumn(21).width = 12
  sheet.views = [{ state: 'frozen', ySplit: RESULT_HEADER_ROW }]
}

function labelInput(sheet: ExcelJS.Worksheet, row: number, label: string, value: string | number) {
  sheet.getCell(row, 1).value = label
  sheet.getCell(row, 1).font = { name: 'Calibri', size: 11 }
  writeInput(sheet, row, 2, value)
}

function columnIndex(letter: string): number {
  return letter.split('').reduce((total, char) => total * 26 + char.charCodeAt(0) - 64, 0)
}

function countCovered(sheetName: string, coverageLetter: string, groupCell: string): string {
  return `COUNTIFS(${sheetName}!A:A,${groupCell},${sheetName}!${coverageLetter}:${coverageLetter},1)`
}

function averageIfCovered(sheetName: string, valueLetter: string, coverageLetter: string, groupCell: string): string {
  const count = countCovered(sheetName, coverageLetter, groupCell)
  return `IF(${count}=0,0,AVERAGEIFS(${sheetName}!${valueLetter}:${valueLetter},${sheetName}!A:A,${groupCell},${sheetName}!${coverageLetter}:${coverageLetter},1))`
}

function averageIfPresent(sheetName: string, valueLetter: string, groupCell: string, blankWhenEmpty = false): string {
  const count = `COUNTIFS(${sheetName}!A:A,${groupCell},${sheetName}!${valueLetter}:${valueLetter},">=1")`
  const average = `AVERAGEIFS(${sheetName}!${valueLetter}:${valueLetter},${sheetName}!A:A,${groupCell},${sheetName}!${valueLetter}:${valueLetter},">=1")`
  return `IF(${count}=0,${blankWhenEmpty ? '""' : '0'},${average})`
}
