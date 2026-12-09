export type EventWindowStatus = 'open' | 'not_started' | 'finished'

export interface EventWindowState {
  status: EventWindowStatus
  startsAtLabel: string
  endsAtLabel: string
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function parseEventDate(value: string): Date | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  const labeled = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4}) · (\d{2}):(\d{2})$/)
  if (labeled) {
    const [, day, month, year, hours, minutes] = labeled
    const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes))
    return Number.isNaN(date.getTime()) ? null : date
  }

  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatEventDateTime(value: string): string {
  const date = parseEventDate(value)
  if (!date) return ''

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function toDateTimeLocalValue(value: string): string {
  const date = parseEventDate(value)
  if (!date) return ''

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDateTimeLocalValue(value: string): string | null {
  const date = parseEventDate(value)
  return date ? date.toISOString() : null
}

export function getEventWindowState(startsAt: string, endsAt: string, now = new Date()): EventWindowState {
  const start = parseEventDate(startsAt)
  const end = parseEventDate(endsAt)

  let status: EventWindowStatus = 'open'
  if (start && now.getTime() < start.getTime()) status = 'not_started'
  else if (end && now.getTime() > end.getTime()) status = 'finished'

  return {
    status,
    startsAtLabel: start ? formatEventDateTime(start.toISOString()) : '',
    endsAtLabel: end ? formatEventDateTime(end.toISOString()) : '',
  }
}

export function votingStatusForWindow(
  startsAt: string,
  endsAt: string,
  now = new Date(),
): 'draft' | 'in_progress' | 'closed' {
  const state = getEventWindowState(startsAt, endsAt, now)
  if (state.status === 'finished') return 'closed'
  if (state.status === 'not_started') return 'draft'
  return 'in_progress'
}

export function assertEventIsOpen(startsAt: string, endsAt: string, now = new Date()): void {
  const state = getEventWindowState(startsAt, endsAt, now)

  if (state.status === 'not_started') {
    throw new Error(
      state.startsAtLabel
        ? `Evento não iniciado. Esta votação começa em ${state.startsAtLabel}.`
        : 'Evento não iniciado.',
    )
  }

  if (state.status === 'finished') {
    throw new Error(
      state.endsAtLabel
        ? `Evento já finalizado. Esta votação encerrou em ${state.endsAtLabel}.`
        : 'Evento já finalizado.',
    )
  }
}
