import { useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { backupFileName, buildBackupWorkbook } from '../services/backupWorkbook'
import { loadScoreBackup } from '../services/loadScoreBackup'

export function ExportBackupCard({ votingId }: { votingId: string }) {
  const [downloading, setDownloading] = useState<'blank' | 'filled' | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const download = async (filled: boolean) => {
    setDownloading(filled ? 'filled' : 'blank')
    setErrorMessage(null)
    try {
      const input = await loadScoreBackup(votingId, filled)
      const bytes = await buildBackupWorkbook(input)
      const blob = new Blob([Uint8Array.from(bytes)], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = backupFileName(input.votingName, filled)
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível gerar a planilha.')
    } finally {
      setDownloading(null)
    }
  }

  return (
    <Card className="flex flex-col gap-3 p-6">
      <h2 className="text-fs16 font-semibold text-ink">Plano B em Excel</h2>
      <p className="text-fs13 text-muted">
        Quatro abas: Banca, Mentores, Bancada de Líderes e Resultado. As fórmulas recalculam a nota e a classificação.
        A planilha em branco já traz os grupos. A com notas traz o que já foi enviado.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="secondary"
          isLoading={downloading === 'blank'}
          loadingLabel="Gerando planilha"
          disabled={downloading != null}
          onClick={() => void download(false)}
        >
          Planilha em branco
        </Button>
        <Button
          type="button"
          variant="secondary"
          isLoading={downloading === 'filled'}
          loadingLabel="Gerando planilha"
          disabled={downloading != null}
          onClick={() => void download(true)}
        >
          Planilha com as notas
        </Button>
      </div>
      {errorMessage ? (
        <p role="alert" className="text-fs12 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
    </Card>
  )
}
