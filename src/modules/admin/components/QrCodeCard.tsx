import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { Card } from '../../../global/components/Card'
import type { Voting } from '../../voting/types/voting'
import { buildJuryAccessLink } from '../utils/juryAccessLink'

export function QrCodeCard({ voting }: { voting: Voting }) {
  const juryLink = useMemo(() => buildJuryAccessLink(voting.id), [voting.id])
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    void QRCode.toDataURL(juryLink, {
      margin: 1,
      width: 240,
      errorCorrectionLevel: 'M',
    }).then((url) => {
      if (active) setQrCodeUrl(url)
    })

    return () => {
      active = false
    }
  }, [juryLink])

  return (
    <Card className="flex flex-col items-center gap-4 p-6 text-center">
      <h2 className="text-fs15 font-semibold text-ink">Aponte a câmera e participe</h2>
      {qrCodeUrl ? (
        <img
          src={qrCodeUrl}
          width={240}
          height={240}
          alt={`QR Code de acesso à votação ${voting.name}`}
          className="rounded-control border border-line bg-white p-3"
        />
      ) : (
        <div className="size-[240px] rounded-control border border-line bg-white" aria-hidden="true" />
      )}
      <p className="text-fs13 font-semibold text-ink">{voting.name}</p>
      <p className="text-fs11 text-muted">Leva ao link do jurado desta votação</p>
    </Card>
  )
}
