import { useState } from 'react'
import { Button } from '../../../global/components/Button'
import { AdminEmailsCard } from '../../auth/components/AdminEmailsCard'
import { CreateVotingModal } from '../components/CreateVotingModal'
import { FeaturedVotingCard } from '../components/FeaturedVotingCard'
import { OtherVotingsCard } from '../components/OtherVotingsCard'
import { PageHeading } from '../components/PageHeading'
import { StatCard } from '../components/StatCard'
import { useVotingsOverview } from '../hooks/useVotingsOverview'

export default function VotingsPage() {
  const { stats, featuredVoting, otherVotings, completionPercentage } = useVotingsOverview()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  return (
    <>
      <PageHeading
        title="Minhas votações"
        description="Boas decisões começam com uma avaliação bem organizada."
        action={<Button onClick={() => setIsCreateModalOpen(true)}>{'+  Nova votação'}</Button>}
      />

      <section aria-label="Resumo administrativo" className="flex gap-4">
        {stats.map(({ id, ...stat }) => (
          <StatCard key={id} {...stat} />
        ))}
      </section>

      {featuredVoting ? (
        <>
          <div className="flex items-start gap-3">
            <h2 className="flex-1 text-fs18 font-semibold text-ink">Em destaque</h2>
            <p className="text-fs11 text-muted">Última atualização: agora</p>
          </div>
          <FeaturedVotingCard voting={featuredVoting} completionPercentage={completionPercentage} />
        </>
      ) : null}

      <OtherVotingsCard votings={otherVotings} />

      <AdminEmailsCard />

      <CreateVotingModal open={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
    </>
  )
}
