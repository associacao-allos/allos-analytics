import { useState, useEffect } from 'react'
import api from '../api/client'
import type { TerapeutaResumo } from '../types/terapeuta'

interface Filters {
  nucleo?: number | null
  abordagem?: number | null
  decano?: number | null
  ativo?: boolean | null
  min_pacientes?: number | null
}

export function useTerapeutasFiltered(filters: Filters) {
  const [data, setData] = useState<TerapeutaResumo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params: Record<string, string> = {}
    if (filters.nucleo) params.nucleo = String(filters.nucleo)
    if (filters.abordagem) params.abordagem = String(filters.abordagem)
    if (filters.decano) params.decano = String(filters.decano)
    if (filters.ativo !== null && filters.ativo !== undefined) params.ativo = String(filters.ativo)
    if (filters.min_pacientes !== undefined && filters.min_pacientes !== null) {
      params.min_pacientes = String(filters.min_pacientes)
    }

    setLoading(true)
    api.get('/terapeutas', { params })
      .then((r) => setData(r.data.terapeutas))
      .finally(() => setLoading(false))
  }, [filters.nucleo, filters.abordagem, filters.decano, filters.ativo, filters.min_pacientes])

  return { data, loading }
}
