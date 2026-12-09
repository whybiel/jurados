import type { SelectOption } from '../../../global/components/Select'

export const SCORE_SCALE_OPTIONS: SelectOption[] = [
  { value: '0 a 10', label: '0 a 10' },
  { value: '0 a 5', label: '0 a 5' },
  { value: '1 a 10', label: '1 a 10' },
]

export const SCORE_INTERVAL_OPTIONS: SelectOption[] = [
  { value: '1 ponto', label: '1 ponto' },
  { value: '0,5 ponto', label: '0,5 ponto' },
  { value: '0,25 ponto', label: '0,25 ponto' },
]

export const SCORE_CALCULATION_OPTIONS: SelectOption[] = [
  { value: 'Média ponderada', label: 'Média ponderada' },
  { value: 'Média simples', label: 'Média simples' },
  { value: 'Soma ponderada', label: 'Soma ponderada' },
]

export const ACCESS_MODE_OPTIONS: SelectOption[] = [
  { value: 'Jurados com o link de acesso', label: 'Jurados com o link de acesso' },
  { value: 'Jurados convidados por e-mail', label: 'Jurados convidados por e-mail' },
  { value: 'Qualquer pessoa com o link', label: 'Qualquer pessoa com o link' },
]

export const MODALITY_OPTIONS: SelectOption[] = [
  { value: 'Dança', label: 'Dança' },
  { value: 'Música', label: 'Música' },
  { value: 'Teatro', label: 'Teatro' },
  { value: 'Outro', label: 'Outro' },
]
