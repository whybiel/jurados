import { Navigate, useParams } from 'react-router-dom'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { evaluatorProfileLabel } from '../../voting/constants/evaluatorProfiles'
import { useGroups } from '../../voting/hooks/useVotingData'
import { JuryGroupItem } from '../components/JuryGroupItem'
import { JuryLayout } from '../components/JuryLayout'
import { useJury } from '../context/JuryContext'

export default function JuryGroupsPage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const groups = useGroups()
  const { participant, submittedGroupIds, unlockedGroupIds, selectGroup } = useJury()
  const firstName = participant.name.trim().split(' ')[0]

  if (participant.profile === 'gestores') {
    return <Navigate to={juryPaths.doubts(votingSlug)} replace />
  }

  return (
    <JuryLayout
      footer={<p className="text-center text-fs11 text-muted">Sua avaliação é individual e confidencial.</p>}
    >
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-[9px]">
          <h1 className="text-fs24 font-bold text-ink">{`Olá, ${firstName}!`}</h1>
          <p className="text-fs14 text-muted">
            {`Papel: ${evaluatorProfileLabel(participant.profile)}. Escolha um grupo para avaliar.`}
          </p>
          <p className="text-fs12 text-muted">
            <span className="font-semibold text-brand">{submittedGroupIds.length}</span>
            {` de ${groups.length} grupos avaliados`}
          </p>
        </section>

        <ul aria-label="Grupos disponíveis" className="flex flex-col gap-[10px]">
          {groups.map((group) => {
            const status = submittedGroupIds.includes(group.id)
              ? 'locked'
              : unlockedGroupIds.includes(group.id)
                ? 'correct'
                : 'open'
            return (
              <JuryGroupItem
                key={group.id}
                group={group}
                status={status}
                evaluationPath={juryPaths.evaluate(votingSlug)}
                onSelect={(groupId) => {
                  void selectGroup(groupId)
                }}
              />
            )
          })}
        </ul>
      </div>
    </JuryLayout>
  )
}
