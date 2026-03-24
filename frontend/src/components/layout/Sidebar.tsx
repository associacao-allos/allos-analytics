import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Eye,
  GitCompareArrows,
  Heart,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Activity,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const { user } = useAuth()

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/terapeutas', label: 'Terapeutas', icon: Users },
    ...(user?.role === 'coordenacao' || user?.role === 'decano'
      ? [{ to: '/supervisao', label: 'Supervisão', icon: Eye }]
      : []),
    { to: '/comparativo', label: 'Comparativo', icon: GitCompareArrows },
    { to: '/resultados', label: 'Resultados', icon: Heart },
    { to: '/financeiro', label: 'Financeiro', icon: DollarSign },
  ]

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } bg-stone-900 text-stone-300 flex flex-col min-h-screen transition-all duration-200 shrink-0`}
    >
      <div className="flex items-center gap-3 px-4 h-16 border-b border-stone-800">
        <Activity className="w-6 h-6 text-primary-400 shrink-0" />
        {!collapsed && (
          <span className="text-lg font-semibold text-stone-50 truncate">
            Allos Analytics
          </span>
        )}
      </div>

      <nav className="flex-1 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-primary-600/10 text-primary-400 border-l-2 border-primary-500'
                  : 'hover:bg-stone-800 hover:text-stone-100 border-l-2 border-transparent'
              }`
            }
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center justify-center h-12 border-t border-stone-800 hover:bg-stone-800 transition-colors"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  )
}
