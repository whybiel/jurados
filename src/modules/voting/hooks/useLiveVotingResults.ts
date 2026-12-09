import { useEffect, useRef, useState } from 'react'
import { getSupabaseClient, shouldUseMocks } from '../../../lib/supabase'
import { reloadVotingResults } from '../services/votingService'
import type { VotingResults } from '../types/voting'
import { useVotingResults } from './useVotingData'

const REFRESH_INTERVAL_MS = 5000

export function useLiveVotingResults(votingId: string): {
  results: VotingResults
  refresh: () => Promise<void>
} {
  const initialResults = useVotingResults(votingId)
  const [results, setResults] = useState(initialResults)
  const refreshRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    setResults(initialResults)
  }, [initialResults])

  useEffect(() => {
    if (!votingId) return

    let active = true
    let requestId = 0
    let debounceId = 0
    let removeChannel: (() => void) | null = null

    const refresh = async () => {
      const currentRequest = ++requestId
      try {
        const nextResults = await reloadVotingResults(votingId)
        if (!active || currentRequest !== requestId) return
        setResults((currentResults) =>
          JSON.stringify(currentResults) === JSON.stringify(nextResults) ? currentResults : nextResults,
        )
      } catch {
        // A tentativa seguinte cobre uma falha pontual de rede.
      }
    }

    const scheduleRefresh = () => {
      window.clearTimeout(debounceId)
      debounceId = window.setTimeout(() => {
        void refresh()
      }, 300)
    }

    refreshRef.current = refresh

    const intervalId = window.setInterval(() => {
      void refresh()
    }, REFRESH_INTERVAL_MS)

    if (!shouldUseMocks()) {
      const supabase = getSupabaseClient()
      void supabase
        .from('votings')
        .select('id')
        .eq('slug', votingId)
        .maybeSingle()
        .then(({ data }) => {
          if (!active) return

          const votingUuid = (data as { id: string } | null)?.id
          if (!votingUuid) return

          const channel = supabase
            .channel(`voting-results:${votingUuid}`)
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'jury_participants', filter: `voting_id=eq.${votingUuid}` },
              scheduleRefresh,
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'evaluations', filter: `voting_id=eq.${votingUuid}` },
              scheduleRefresh,
            )
            .on(
              'postgres_changes',
              { event: '*', schema: 'public', table: 'evaluation_scores' },
              scheduleRefresh,
            )
            .subscribe()

          if (!active) {
            void supabase.removeChannel(channel)
            return
          }

          removeChannel = () => {
            void supabase.removeChannel(channel)
          }
        })
    }

    return () => {
      active = false
      refreshRef.current = async () => {}
      window.clearInterval(intervalId)
      window.clearTimeout(debounceId)
      removeChannel?.()
    }
  }, [votingId])

  return {
    results,
    refresh: () => refreshRef.current(),
  }
}
