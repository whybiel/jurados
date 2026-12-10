import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { EVALUATOR_PROFILES, type EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import type { Criterion } from '../../voting/types/voting'

interface CriteriaListCardProps {
  criteria: Criterion[]
  onChangeCriterion: (
    criterionId: string,
    patch: Partial<Pick<Criterion, 'name' | 'description' | 'weight' | 'evaluatorProfile'>>,
  ) => void
  onAddCriterion: () => void
  onRemoveCriterion: (criterionId: string) => void
}

export function CriteriaListCard({
  criteria,
  onChangeCriterion,
  onAddCriterion,
  onRemoveCriterion,
}: CriteriaListCardProps) {
  const totalWeight = criteria.reduce((sum, criterion) => sum + Number(criterion.weight), 0)
  const isWeightComplete = totalWeight === 100

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between pb-[14px]">
        <div className="flex gap-10 text-fs10 font-semibold text-muted">
          <span>PONTO AVALIADO</span>
          <span className="ml-auto">IMPORTÂNCIA</span>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onAddCriterion}>
          + Ponto
        </Button>
      </div>

      <ul className="flex flex-col gap-3">
        {criteria.map((criterion) => (
          <li key={criterion.id} className="rounded-control border border-line p-4">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-3 w-[13px] text-fs18 text-line-strong">
                ⠿
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <input
                  aria-label="Nome do ponto avaliado"
                  value={criterion.name}
                  onChange={(event) => onChangeCriterion(criterion.id, { name: event.target.value })}
                  className="w-full rounded-field border border-line-strong bg-white px-3 py-2 text-fs14 font-semibold text-ink outline-none transition-colors hover:border-muted focus:border-brand"
                />
                <input
                  aria-label="Descrição do ponto avaliado"
                  value={criterion.description}
                  onChange={(event) => onChangeCriterion(criterion.id, { description: event.target.value })}
                  className="w-full rounded-field border border-line-strong bg-white px-3 py-2 text-fs12 text-muted outline-none transition-colors hover:border-muted focus:border-brand"
                />
                <select
                  aria-label={`Papel de ${criterion.name}`}
                  value={criterion.evaluatorProfile}
                  onChange={(event) =>
                    onChangeCriterion(criterion.id, {
                      evaluatorProfile: event.target.value as EvaluatorProfileId,
                    })
                  }
                  className="w-full rounded-field border border-line-strong bg-white px-3 py-2 text-fs12 text-ink outline-none transition-colors hover:border-muted focus:border-brand"
                >
                  {EVALUATOR_PROFILES.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-1">
                  <input
                    aria-label={`Peso de ${criterion.name}`}
                    type="number"
                    min={0}
                    max={100}
                    value={criterion.weight}
                    onChange={(event) =>
                      onChangeCriterion(criterion.id, { weight: Number(event.target.value) || 0 })
                    }
                    className="w-[72px] rounded-field border border-line-strong bg-white px-3 py-2 text-center text-fs13 font-semibold text-ink outline-none transition-colors hover:border-muted focus:border-brand"
                  />
                  <span className="text-fs12 text-muted">%</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCriterion(criterion.id)}
                  disabled={criteria.length <= 1}
                  className="text-fs11 font-medium text-muted transition-colors hover:text-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Remover
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex items-start justify-between pt-5">
        <p className="text-fs12 text-muted">Peso total dos critérios</p>
        <p
          className={`whitespace-pre text-fs13 font-semibold ${isWeightComplete ? 'text-success' : 'text-brand-dark'}`}
        >
          {`${totalWeight}%${isWeightComplete ? '  ✓' : ''}`}
        </p>
      </div>
    </Card>
  )
}
