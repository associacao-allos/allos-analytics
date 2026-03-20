import { useState, useEffect } from 'react'
import api from '../api/client'
import type { OrsResponse } from '../types/clinico'

interface OrsFilters {
  terapeuta_id?: number | null
  nucleo?: number | null
}

export function useOrs(filters?: OrsFilters) {
  const [data, setData] = useState<OrsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params: Record<string, string> = {}
    if (filters?.terapeuta_id) params.terapeuta_id = String(filters.terapeuta_id)
    if (filters?.nucleo) params.nucleo = String(filters.nucleo)

    setLoading(true)
    api.get<OrsResponse>('/clinico/ors', { params })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [filters?.terapeuta_id, filters?.nucleo])

  return { data, loading }
}
