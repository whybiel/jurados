import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../modules/admin/components/AdminLayout'
import { VotingLayout } from '../modules/admin/components/VotingLayout'
import { AdminAuthGuard } from '../modules/auth/components/AdminAuthGuard'
import { JuryFlow } from '../modules/jury/components/JuryFlow'
import { adminPaths } from './paths'
import { CatchAllRedirect } from './CatchAllRedirect'

const AdminLoginPage = lazy(() => import('../modules/auth/components/AdminLoginPage'))
const VotingsPage = lazy(() => import('../modules/admin/pages/VotingsPage'))
const VotingConfigurationPage = lazy(() => import('../modules/admin/pages/VotingConfigurationPage'))
const VotingGroupsPage = lazy(() => import('../modules/admin/pages/VotingGroupsPage'))
const VotingCriteriaPage = lazy(() => import('../modules/admin/pages/VotingCriteriaPage'))
const VotingSharePage = lazy(() => import('../modules/admin/pages/VotingSharePage'))
const VotingResultsPage = lazy(() => import('../modules/admin/pages/VotingResultsPage'))

const JuryIdentificationPage = lazy(() => import('../modules/jury/pages/JuryIdentificationPage'))
const JuryGroupsPage = lazy(() => import('../modules/jury/pages/JuryGroupsPage'))
const JuryGuidePage = lazy(() => import('../modules/jury/pages/JuryGuidePage'))
const JuryEvaluationPage = lazy(() => import('../modules/jury/pages/JuryEvaluationPage'))
const JuryReviewPage = lazy(() => import('../modules/jury/pages/JuryReviewPage'))
const JuryConfirmationPage = lazy(() => import('../modules/jury/pages/JuryConfirmationPage'))
const JuryDoubtsPage = lazy(() => import('../modules/jury/pages/JuryDoubtsPage'))
const JuryEntryPage = lazy(() => import('../modules/jury/pages/JuryEntryPage'))
const JuryRolePage = lazy(() =>
  import('../modules/jury/pages/JuryEntryPage').then((module) => ({ default: module.JuryRolePage })),
)
const ShortCodePage = lazy(() => import('../modules/jury/pages/ShortCodePage'))

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<JuryEntryPage />} />
      <Route path="/banca" element={<JuryRolePage profile="banca" />} />
      <Route path="/mentores" element={<JuryRolePage profile="mentores" />} />
      <Route path="/duvidas" element={<JuryRolePage profile="gestores" />} />

      <Route path={adminPaths.login} element={<AdminLoginPage />} />

      <Route path="/admin" element={<AdminAuthGuard />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to={adminPaths.votings} replace />} />
          <Route path="votacoes" element={<VotingsPage />} />
          <Route path="votacoes/:votingId" element={<VotingLayout />}>
            <Route index element={<Navigate to="configurar" replace />} />
            <Route path="configurar" element={<VotingConfigurationPage />} />
            <Route path="grupos" element={<VotingGroupsPage />} />
            <Route path="criterios" element={<VotingCriteriaPage />} />
            <Route path="compartilhar" element={<VotingSharePage />} />
            <Route path="resultados" element={<VotingResultsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="/jurado" element={<Navigate to="/" replace />} />
      <Route path="/jurado/:votingSlug" element={<JuryFlow />}>
        <Route index element={<Navigate to="identificacao" replace />} />
        <Route path="identificacao" element={<JuryIdentificationPage />} />
        <Route path="grupos" element={<JuryGroupsPage />} />
        <Route path="como-avaliar" element={<JuryGuidePage />} />
        <Route path="avaliar" element={<JuryEvaluationPage />} />
        <Route path="revisao" element={<JuryReviewPage />} />
        <Route path="confirmacao" element={<JuryConfirmationPage />} />
        <Route path="duvidas" element={<JuryDoubtsPage />} />
      </Route>

      <Route path="/:shortCode" element={<ShortCodePage />} />
      <Route path="*" element={<CatchAllRedirect />} />
    </Routes>
  )
}
