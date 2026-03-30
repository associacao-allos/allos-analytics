import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Layout } from './components/layout/Layout'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { TerapeutasPage } from './pages/TerapeutasPage'
import { TerapeutaDetalhePage } from './pages/TerapeutaDetalhePage'
import { ComparativoPage } from './pages/ComparativoPage'
import { ResultadosPage } from './pages/ResultadosPage'
import { FinanceiroPage } from './pages/FinanceiroPage'
import { SupervisaoPage } from './pages/SupervisaoPage'
import { SupervisaoDetalhePage } from './pages/SupervisaoDetalhePage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RoleGuard({ allowed, children }: { allowed: string[]; children: React.ReactNode }) {
  const { user } = useAuth()
  if (user && !allowed.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function RootRedirect() {
  const { user } = useAuth()
  if (user?.role === 'decano') return <Navigate to="/supervisao" replace />
  return <Navigate to="/dashboard" replace />
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/terapeutas" element={<TerapeutasPage />} />
          <Route path="/terapeutas/:id" element={<TerapeutaDetalhePage />} />
          <Route path="/comparativo" element={<RoleGuard allowed={['admin', 'coordenacao']}><ComparativoPage /></RoleGuard>} />
          <Route path="/resultados" element={<ResultadosPage />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route path="/supervisao" element={<SupervisaoPage />} />
          <Route path="/supervisao/:id" element={<SupervisaoDetalhePage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
