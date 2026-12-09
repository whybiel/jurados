import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { SectionIntro } from '../../../global/components/SectionIntro'
import { adminPaths } from '../../../routes/paths'
import { getSuggestedGroupColor } from '../../voting/constants/groupColors'
import { useVotingSession } from '../../voting/context/VotingSessionContext'
import type { Group } from '../../voting/types/voting'
import { GroupFormModal } from '../components/GroupFormModal'
import { GroupsTable } from '../components/GroupsTable'
import type { GroupFormData } from '../schemas/groupFormSchema'

type GroupModalState =
  | { mode: 'closed' }
  | { mode: 'create' }
  | { mode: 'edit'; group: Group }

export default function VotingGroupsPage() {
  const { votingId = '' } = useParams()
  const { groups, addGroup, updateGroup } = useVotingSession()
  const [modalState, setModalState] = useState<GroupModalState>({ mode: 'closed' })

  const closeModal = () => setModalState({ mode: 'closed' })

  const handleSubmitGroup = async (data: GroupFormData) => {
    if (modalState.mode === 'create') {
      await addGroup(data)
    } else if (modalState.mode === 'edit') {
      await updateGroup(modalState.group.id, data)
    }
    closeModal()
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <SectionIntro title="Grupos participantes" description="Cadastre e organize quem será avaliado." />
        <Button onClick={() => setModalState({ mode: 'create' })}>{'+  Adicionar grupo'}</Button>
      </div>

      <GroupsTable groups={groups} onEditGroup={(group) => setModalState({ mode: 'edit', group })} />

      <div className="flex items-start justify-between gap-4">
        <p className="text-fs12 text-muted">A ordem acima é a mesma exibida aos jurados.</p>
        <ButtonLink to={adminPaths.votingStep(votingId, 'criterios')}>{'Definir critérios  →'}</ButtonLink>
      </div>

      <GroupFormModal
        open={modalState.mode !== 'closed'}
        mode={modalState.mode === 'edit' ? 'edit' : 'create'}
        suggestedColor={getSuggestedGroupColor(groups.map((group) => group.color))}
        initialValues={
          modalState.mode === 'edit'
            ? {
                name: modalState.group.name,
                color: modalState.group.color,
              }
            : undefined
        }
        onClose={closeModal}
        onSubmit={handleSubmitGroup}
      />
    </>
  )
}
