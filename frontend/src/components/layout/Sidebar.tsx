import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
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
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

interface SidebarProps {
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
}

export function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const { user } = useAuth()
  const { pathname } = useLocation()

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname, setMobileOpen])

  const isDecano = user?.role === 'decano'
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/terapeutas', label: 'Terapeutas', icon: Users },
    ...(user?.role === 'coordenacao' || user?.role === 'decano' || user?.role === 'admin'
      ? [{ to: '/supervisao', label: 'Supervisão', icon: Eye }]
      : []),
    ...(!isDecano
      ? [{ to: '/comparativo', label: 'Comparativo', icon: GitCompareArrows }]
      : []),
    { to: '/resultados', label: 'Resultados', icon: Heart },
    { to: '/financeiro', label: 'Financeiro', icon: DollarSign },
  ]

  const sidebarContent = (isDrawer: boolean) => (
    <>
      <div className="flex items-center gap-3 px-4 h-16 border-b border-stone-800">
        <Activity className="w-6 h-6 text-primary-400 shrink-0" />
        {(!collapsed || isDrawer) && (
          <span className="text-lg font-semibold text-stone-50 truncate">
            Allos Analytics
          </span>
        )}
        {isDrawer && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto p-1 rounded hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-primary-600/10 text-primary-400 border-l-2 border-primary-500'
                  : 'hover:bg-stone-800 hover:text-stone-100 border-l-2 border-transparent'
              }`
            }
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {(!collapsed || isDrawer) && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {!isDrawer && (
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center justify-center h-12 border-t border-stone-800 hover:bg-stone-800 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      )}
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col min-h-screen shrink-0 bg-stone-900 text-stone-300 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-stone-900 text-stone-300 flex flex-col transform transition-transform duration-200 md:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent(true)}
      </aside>
    </>
  )
}
