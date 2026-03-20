import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { Layout } from './components/layout/Layout'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { TerapeutasPage } from './pages/TerapeutasPage'
import { TerapeutaDetalhePage } from './pages/TerapeutaDetalhePage'
import { ComparativoPage } from './pages/ComparativoPage'
import { ResultadosPage } from './pages/ResultadosPage'
import { CompetenciasPage } from './pages/CompetenciasPage'
import { FinanceiroPage } from './pages/FinanceiroPage'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/terapeutas" element={<TerapeutasPage />} />
          <Route path="/terapeutas/:id" element={<TerapeutaDetalhePage />} />
          <Route path="/comparativo" element={<ComparativoPage />} />
          <Route path="/resultados" element={<ResultadosPage />} />
          <Route path="/competencias" element={<CompetenciasPage />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
