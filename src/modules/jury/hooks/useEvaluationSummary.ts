import { useMemo } from 'react'
import { useGroups } from '../../voting/hooks/useVotingData'
import { criterionDraftScore, isCriterionDraftComplete } from '../services/juryHelpers'
import { useJury } from '../context/JuryContext'
import { useProfileCriteria } from './useProfileCriteria'

/** Reúne o grupo em avaliação, os pontos e a média das notas do jurado. */
export function useEvaluationSummary() {
  const { selectedGroupId, drafts } = useJury()
  const groups = useGroups()
  const criteria = useProfileCriteria()

  return useMemo(() => {
    const selectedGroup =
      groups.find((group) => group.id === selectedGroupId) ??
      groups[0] ?? {
        id: '',
        position: '01',
        name: 'Grupo',
        tagline: '',
        modality: '',
        color: '#FF0078',
        isActive: true,
      }
    const applicable = criteria.filter((criterion) => !drafts[criterion.id]?.abstained)
    const scoredCount = criteria.filter((criterion) => isCriterionDraftComplete(criterion, drafts[criterion.id])).length
    const totalWeight = applicable.reduce((sum, criterion) => sum + criterion.weight, 0)
    const weightedSum = applicable.reduce((sum, criterion) => {
      const score = criterionDraftScore(criterion, drafts[criterion.id]) ?? 0
      return sum + score * criterion.weight
    }, 0)

    return {
      selectedGroup,
      criteria,
      scoredCount,
      isComplete: scoredCount === criteria.length && criteria.length > 0,
      averageScore: totalWeight === 0 ? 0 : weightedSum / totalWeight,
    }
  }, [groups, criteria, drafts, selectedGroupId])
}
