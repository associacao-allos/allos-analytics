import { useState, useEffect } from 'react'
import api from '../api/client'
import type { FiltrosResponse } from '../types/filtros'

export function useFiltros() {
  const [filtros, setFiltros] = useState<FiltrosResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<FiltrosResponse>('/filtros')
      .then((r) => setFiltros(r.data))
      .finally(() => setLoading(false))
  }, [])

  return { filtros, loading }
}
