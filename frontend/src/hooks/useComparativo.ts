import { useState, useEffect } from 'react'
import api from '../api/client'
import type { ComparativoResponse } from '../types/comparativo'

export function useComparativo(grupoPor: string) {
  const [data, setData] = useState<ComparativoResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get<ComparativoResponse>('/comparativo', { params: { grupo_por: grupoPor } })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [grupoPor])

  return { data, loading }
}
