import { BrowserRouter, Routes, Route, Navigate, Outlet, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Sidebar } from './components/Sidebar'
import { Login } from './pages/Login'
import { Engagements } from './pages/Engagements'
import { Dashboard } from './pages/Dashboard'
import { Checklist } from './pages/Checklist'
import { Evidence } from './pages/Evidence'
import { Review } from './pages/Review'
import { ManagerCentre } from './pages/ManagerCentre'
import { KnowledgeBase } from './pages/KnowledgeBase'
import { Report } from './pages/Report'
import { ClientPortal } from './pages/ClientPortal'
import { RiskRegister } from './pages/RiskRegister'
import { PolicyTracker } from './pages/PolicyTracker'
import { NCRTracker } from './pages/NCRTracker'
import { AICopilot } from './pages/AICopilot'
import { useNotifications } from './hooks/useNotifications'
import { useEngagement } from './hooks/useEngagement'
import { CopilotProvider } from './contexts/CopilotContext'

function AppLayout() {
  const { engagementId } = useParams()
  useNotifications(engagementId)
  const { data: engagement } = useEngagement(engagementId || '')

  return (
    <CopilotProvider
      engagementId={engagementId}
      engagementName={engagement ? `${engagement.engagementCode}` : undefined}
      phaseName={engagement ? `Phase ${engagement.currentPhase}` : 'Gap Assessment'}
    >
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </CopilotProvider>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireRole({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) return <Navigate to="/engagements" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RequireAuth><AppLayout /></RequireAuth>}>
            <Route index element={<Navigate to="/engagements" replace />} />
            <Route path="engagements" element={<Engagements />} />
            <Route path="knowledge-base" element={<KnowledgeBase />} />
            <Route path="engagement/:engagementId">
              <Route index element={<Dashboard />} />
              <Route path="checklist" element={<Checklist />} />
              <Route path="evidence" element={<Evidence />} />
              <Route path="review" element={<Review />} />
              <Route path="report" element={<Report />} />
              <Route path="client-portal" element={<ClientPortal />} />
              <Route path="risk-register" element={<RiskRegister />} />
              <Route path="policy-tracker" element={<PolicyTracker />} />
              <Route path="ncr" element={<NCRTracker />} />
              <Route path="ai-copilot" element={<AICopilot />} />
              <Route path="manager" element={
                <RequireRole roles={['MANAGER', 'PARTNER', 'ADMIN']}>
                  <ManagerCentre />
                </RequireRole>
              } />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/engagements" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
