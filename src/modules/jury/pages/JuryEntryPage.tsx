import { Link, Navigate } from 'react-router-dom'
import { Logo } from '../../../global/components/Logo'
import { juryPaths } from '../../../routes/paths'
import { EVALUATOR_PROFILES } from '../../voting/constants/evaluatorProfiles'
import type { EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import { useVotings } from '../../voting/hooks/useVotingData'
import type { Voting } from '../../voting/types/voting'

export default function JuryEntryPage() {
  const votings = useVotings()
  const openVotings = votings.filter((voting) => voting.status === 'in_progress')

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-8 px-6 py-10">
      <Logo />
      <header className="flex flex-col gap-2">
        <h1 className="text-fs32 font-bold text-ink">Escolha seu papel na avaliação</h1>
        <p className="text-fs15 text-muted">Acesse a votação aberta e comece em poucos toques.</p>
      </header>
      <OpenVotingChoices votings={openVotings} />
    </main>
  )
}

export function JuryRolePage({ profile }: { profile: EvaluatorProfileId }) {
  const votings = useVotings()
  const openVotings = votings.filter((voting) => voting.status === 'in_progress')

  if (openVotings.length === 1) {
    return <Navigate to={`${juryPaths.identification(openVotings[0].id)}?papel=${profile}`} replace />
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-8 px-6 py-10">
      <Logo />
      <h1 className="text-fs28 font-bold text-ink">{profileLabel(profile)}</h1>
      <OpenVotingChoices votings={openVotings} profile={profile} />
    </main>
  )
}

function OpenVotingChoices({
  votings,
  profile,
}: {
  votings: Voting[]
  profile?: EvaluatorProfileId
}) {
  if (votings.length === 0) {
    return <p className="text-fs15 text-muted">Nenhuma votação aberta no momento.</p>
  }

  if (votings.length === 1 && !profile) {
    return <RoleLinks voting={votings[0]} />
  }

  return (
    <ul className="flex flex-col gap-6">
      {votings.map((voting) => (
        <li key={voting.id} className="flex flex-col gap-3">
          <p className="text-fs16 font-semibold text-ink">{voting.name}</p>
          {profile ? (
            <Link
              to={`${juryPaths.identification(voting.id)}?papel=${profile}`}
              className="rounded-card border border-line bg-white px-4 py-4 text-fs16 font-semibold text-ink"
            >
              Entrar
            </Link>
          ) : (
            <RoleLinks voting={voting} />
          )}
        </li>
      ))}
    </ul>
  )
}

function RoleLinks({ voting }: { voting: Voting }) {
  return (
    <div className="flex flex-col gap-3">
      {EVALUATOR_PROFILES.map((option) => (
        <Link
          key={option.id}
          to={`${juryPaths.identification(voting.id)}?papel=${option.id}`}
          className="rounded-card border border-line bg-white px-4 py-5 text-fs18 font-semibold text-ink hover:border-brand"
        >
          {option.label}
        </Link>
      ))}
    </div>
  )
}

function profileLabel(profile: EvaluatorProfileId): string {
  return EVALUATOR_PROFILES.find((option) => option.id === profile)?.label ?? profile
}
