import { useLocation } from 'react-router-dom'
import { Sun, Moon, LogOut, Menu } from 'lucide-react'
import { useDarkMode } from '../../hooks/useDarkMode'
import { useAuth } from '../../contexts/AuthContext'

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/dashboard': 'Dashboard',
  '/terapeutas': 'Terapeutas',
  '/comparativo': 'Comparativo',
  '/resultados': 'Resultados Clinicos',
  '/financeiro': 'Financeiro',
  '/supervisao': 'Supervisão',
  '/login': 'Login',
}

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { pathname } = useLocation()
  const { dark, toggle } = useDarkMode()
  const { user, logout } = useAuth()

  const title = pageTitles[pathname]
    || (pathname.startsWith('/terapeutas/') ? 'Detalhe Terapeuta' : undefined)
    || (pathname.startsWith('/supervisao/') ? 'Supervisão' : undefined)
    || ''

  const displayName = user?.nome || user?.username || ''

  return (
    <header className="h-14 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex items-center justify-between px-4 md:px-6 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors md:hidden"
          title="Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base font-semibold text-stone-900 dark:text-stone-50">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={toggle}
          className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          title={dark ? 'Modo claro' : 'Modo escuro'}
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {user && (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-sm text-stone-500 dark:text-stone-400 truncate max-w-[160px]">
              {displayName}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 uppercase tracking-wide">
              {user.role}
            </span>
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-400"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
