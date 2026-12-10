/** Compara nomes ignorando maiúsculas, acentos e espaços repetidos. */
export function normalizePersonName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim()
}

const RESERVED_SHORT_CODES = new Set(['admin', 'jurado', 'banca', 'mentores', 'duvidas'])

export function normalizeShortCode(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z]/g, '')
}

export function isReservedShortCode(value: string): boolean {
  return RESERVED_SHORT_CODES.has(value)
}
