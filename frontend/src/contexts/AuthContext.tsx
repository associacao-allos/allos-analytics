import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react'
import api from '../api/client'
import type { AuthUser, LoginResponse } from '../types/auth'

interface AuthContextType {
  user: AuthUser | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

function getUserFromStorage(): AuthUser | null {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')
  const username = localStorage.getItem('username')
  if (token && role && username) {
    const associadoRaw = localStorage.getItem('associado_id')
    const nome = localStorage.getItem('nome')
    return {
      username,
      role,
      associado_id: associadoRaw ? Number(associadoRaw) : undefined,
      nome: nome || undefined,
    }
  }
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(getUserFromStorage)

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<LoginResponse>('/auth/login', { username, password })
    localStorage.setItem('token', data.access_token)
    localStorage.setItem('role', data.role)
    localStorage.setItem('username', username)
    if (data.associado_id != null) {
      localStorage.setItem('associado_id', String(data.associado_id))
    } else {
      localStorage.removeItem('associado_id')
    }
    if (data.nome) {
      localStorage.setItem('nome', data.nome)
    } else {
      localStorage.removeItem('nome')
    }
    setUser({
      username,
      role: data.role,
      associado_id: data.associado_id ?? undefined,
      nome: data.nome ?? undefined,
    })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('username')
    localStorage.removeItem('associado_id')
    localStorage.removeItem('nome')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, login, logout, isAuthenticated: !!user }),
    [user, login, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
