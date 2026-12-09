import { useMemo } from 'react'
import { useGroups } from '../../voting/hooks/useVotingData'
import { useProfileCriteria } from './useProfileCriteria'
import { useJury } from '../context/JuryContext'

/** Reúne o grupo em avaliação, os critérios e a média ponderada das notas do jurado. */
export function useEvaluationSummary() {
  const { selectedGroupId, scores } = useJury()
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
    const scoredCount = criteria.filter((criterion) => scores[criterion.id] != null).length
    const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0)
    const weightedSum = criteria.reduce((sum, criterion) => sum + (scores[criterion.id] ?? 0) * criterion.weight, 0)

    return {
      selectedGroup,
      criteria,
      scoredCount,
      isComplete: scoredCount === criteria.length && criteria.length > 0,
      averageScore: totalWeight === 0 ? 0 : weightedSum / totalWeight,
    }
  }, [groups, criteria, scores, selectedGroupId])
}
