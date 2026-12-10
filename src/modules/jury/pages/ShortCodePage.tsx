import { use } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Logo } from '../../../global/components/Logo'
import { juryPaths } from '../../../routes/paths'
import { fetchVotingByShortCode } from '../../voting/services/votingService'

export default function ShortCodePage() {
  const { shortCode = '' } = useParams()
  const normalized = shortCode.toLocaleLowerCase('pt-BR')

  if (normalized !== shortCode) {
    return <Navigate to={`/${normalized}`} replace />
  }

  const voting = use(fetchVotingByShortCode(normalized))
  if (!voting) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 px-6 py-10">
        <Logo />
        <h1 className="text-fs28 font-bold text-ink">Endereço não encontrado</h1>
        <p className="text-fs15 text-muted">Confira o código da votação ou volte para a página inicial.</p>
        <Link to="/" className="text-fs14 font-semibold text-brand">
          Ir para o início
        </Link>
      </main>
    )
  }

  return <Navigate to={juryPaths.identification(voting.id)} replace />
}
