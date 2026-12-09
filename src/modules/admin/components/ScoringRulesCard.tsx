import { Card } from '../../../global/components/Card'
import { Select } from '../../../global/components/Select'
import {
  SCORE_CALCULATION_OPTIONS,
  SCORE_INTERVAL_OPTIONS,
  SCORE_SCALE_OPTIONS,
} from '../../voting/constants/scoringOptions'
import type { ScoringRule } from '../../voting/types/voting'

interface ScoringRulesCardProps {
  rule: ScoringRule
  onChange: (patch: Partial<ScoringRule>) => void
}

export function ScoringRulesCard({ rule, onChange }: ScoringRulesCardProps) {
  return (
    <Card className="flex flex-col gap-[18px] p-6">
      <h2 className="text-fs16 font-semibold text-ink">Regras de pontuação</h2>

      <Select
        label="Escala das notas"
        value={rule.scale}
        options={SCORE_SCALE_OPTIONS}
        onChange={(event) => onChange({ scale: event.target.value })}
      />
      <Select
        label="Intervalo entre notas"
        value={rule.interval}
        options={SCORE_INTERVAL_OPTIONS}
        onChange={(event) => onChange({ interval: event.target.value })}
      />
      <Select
        label="Cálculo do resultado"
        value={rule.calculation}
        options={SCORE_CALCULATION_OPTIONS}
        onChange={(event) => onChange({ calculation: event.target.value })}
      />

      <div className="flex flex-col gap-2 border-t border-line pt-[11px]">
        <p className="whitespace-pre text-fs11 font-medium text-success">{'✓  Todos os critérios são obrigatórios'}</p>
        <p className="text-fs11 text-muted">
          O jurado revisa as notas antes de enviar. Depois do envio, a avaliação é finalizada.
        </p>
      </div>
    </Card>
  )
}
