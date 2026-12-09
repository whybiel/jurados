import { useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { resetVotingResults } from '../../voting/services/votingService'

export function ResetVotingCard({
  votingId,
  onReset,
}: {
  votingId: string
  onReset: () => Promise<void>
}) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleReset = async () => {
    setIsResetting(true)
    setErrorMessage(null)
    try {
      await resetVotingResults(votingId)
      await onReset()
      setIsConfirming(false)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível resetar a votação.')
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <Card className="flex flex-col gap-3 p-6">
      <h2 className="text-fs16 font-semibold text-ink">Resetar votação</h2>
      <p className="text-fs13 text-muted">
        Apaga os participantes, as notas e a classificação. Grupos, critérios e o período da votação permanecem.
      </p>

      {isConfirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={handleReset} isLoading={isResetting} loadingLabel="Resetando">
            Apagar notas e participantes
          </Button>
          <Button type="button" variant="ghost" onClick={() => setIsConfirming(false)} disabled={isResetting}>
            Cancelar
          </Button>
        </div>
      ) : (
        <Button type="button" variant="secondary" className="self-start" onClick={() => setIsConfirming(true)}>
          Resetar votação
        </Button>
      )}

      {errorMessage ? (
        <p role="alert" className="text-fs12 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
    </Card>
  )
}
