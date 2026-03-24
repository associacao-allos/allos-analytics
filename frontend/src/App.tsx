import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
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
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route path="/supervisao" element={<SupervisaoPage />} />
          <Route path="/supervisao/:id" element={<SupervisaoDetalhePage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
