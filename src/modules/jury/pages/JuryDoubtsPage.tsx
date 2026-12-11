import { useEffect, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { FINAL_SCORE_CAPTION } from '../../voting/constants/evaluatorProfiles'
import { AGREEMENT_SCALE_CAPTION } from '../../voting/constants/promptRubric'
import { useGroups } from '../../voting/hooks/useVotingData'
import { useJury } from '../context/JuryContext'
import { useProfileCriteria } from '../hooks/useProfileCriteria'
import { JuryLayout } from '../components/JuryLayout'
import { ScorePicker } from '../components/ScorePicker'
import { fetchGestorAnswers, isCriterionDraftComplete, submitGestorReview } from '../services/juryService'
import { createEmptyDraft } from '../services/juryHelpers'
import type { CriterionDraft } from '../types/jury'

export default function JuryDoubtsPage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const groups = useGroups()
  const criteria = useProfileCriteria()
  const { participant } = useJury()
  const criterion = criteria.find((item) => item.inputKind === 'questions') ?? criteria[0]
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [locked, setLocked] = useState<Record<string, boolean>>({})
  const [answers, setAnswers] = useState<Record<string, CriterionDraft>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!participant.id || !criterion) return
    let active = true
    fetchGestorAnswers(votingSlug, participant.id, criterion)
      .then((rows) => {
        if (!active) return
        const nextSelected: Record<string, boolean> = {}
        const nextLocked: Record<string, boolean> = {}
        const nextAnswers: Record<string, CriterionDraft> = {}
        for (const row of rows) {
          nextSelected[row.groupId] = true
          nextLocked[row.groupId] = row.locked
          nextAnswers[row.groupId] = row.draft
        }
        setSelected(nextSelected)
        setLocked(nextLocked)
        setAnswers(nextAnswers)
        setDone(rows.length > 0 && rows.every((row) => row.locked))
      })
      .catch((error: unknown) => {
        if (active) setErrorMessage(error instanceof Error ? error.message : 'Não foi possível carregar suas respostas.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [criterion, participant.id, votingSlug])

  const selectedGroups = useMemo(() => groups.filter((group) => selected[group.id]), [groups, selected])
  const canConclude =
    Boolean(criterion) &&
    !isLoading &&
    selectedGroups.every(
      (group) => !criterion || locked[group.id] || isCriterionDraftComplete(criterion, answers[group.id]),
    )

  if (!participant.name || participant.profile !== 'gestores') {
    return <Navigate to={juryPaths.identification(votingSlug)} replace />
  }

  if (!criterion) {
    return (
      <JuryLayout>
        <p className="text-fs14 text-muted">Este papel ainda não tem perguntas configuradas.</p>
      </JuryLayout>
    )
  }

  const toggleGroup = (groupId: string) => {
    if (locked[groupId]) return
    setDone(false)
    setSelected((current) => ({ ...current, [groupId]: !current[groupId] }))
    setAnswers((current) => ({
      ...current,
      [groupId]: current[groupId] ?? createEmptyDraft(criterion),
    }))
  }

  const setQuestionScore = (groupId: string, questionId: string, score: number) => {
    setAnswers((current) => {
      const draft = current[groupId] ?? createEmptyDraft(criterion)
      return {
        ...current,
        [groupId]: { ...draft, items: { ...draft.items, [questionId]: score } },
      }
    })
  }

  const conclude = async () => {
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await submitGestorReview({
        votingId: votingSlug,
        participant,
        criterion,
        groups: selectedGroups
          .filter((group) => !locked[group.id])
          .map((group) => ({
            groupId: group.id,
            draft: answers[group.id] ?? createEmptyDraft(criterion),
          })),
      })
      setDone(true)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível concluir.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <JuryLayout
      backTo={juryPaths.identification(votingSlug)}
      footer={
        done ? null : (
          <Button fullWidth disabled={!canConclude || isSubmitting} isLoading={isSubmitting} onClick={() => void conclude()}>
            Concluí minha avaliação
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-2">
          <p className="text-fs10 font-semibold text-brand">BANCADA DE LÍDERES</p>
          <h1 className="text-fs25 font-bold text-ink">{participant.name}</h1>
          <p className="text-fs13 text-muted">
            Marque os grupos que consultaram você e responda as perguntas de cada um. {FINAL_SCORE_CAPTION}
          </p>
          <p className="text-fs12 text-muted">{AGREEMENT_SCALE_CAPTION}</p>
        </header>

        {done ? (
          <p className="rounded-card bg-success-soft px-4 py-4 text-fs14 font-semibold text-success">
            Avaliação concluída. Se precisar corrigir, peça ao admin para desbloquear.
          </p>
        ) : null}

        {isLoading ? <p className="text-fs13 text-muted">Carregando grupos...</p> : null}

        <ul className="flex flex-col gap-3">
          {groups.map((group) => {
            const isSelected = Boolean(selected[group.id])
            const isLocked = Boolean(locked[group.id])
            const draft = answers[group.id] ?? createEmptyDraft(criterion)
            return (
              <li key={group.id} className="rounded-card border border-line bg-white p-4">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={isSelected}
                    disabled={isLocked || done}
                    onChange={() => toggleGroup(group.id)}
                  />
                  <span className="text-fs14 font-semibold text-ink">{group.name}</span>
                  {isLocked ? <span className="text-fs11 text-success">Enviada</span> : null}
                </label>
                {isSelected && !isLocked && !done ? (
                  <ul className="mt-4 flex flex-col gap-4">
                    {criterion.questions.map((question) => (
                      <li key={question.id} className="flex flex-col gap-2">
                        <p className="text-fs13 text-ink">{question.prompt}</p>
                        <ScorePicker
                          label={question.prompt}
                          value={draft.items[question.id] ?? null}
                          onChange={(score) => setQuestionScore(group.id, question.id, score)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            )
          })}
        </ul>

        {errorMessage ? (
          <p role="alert" className="text-fs12 text-brand-dark">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </JuryLayout>
  )
}
