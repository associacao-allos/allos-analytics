import { useState, useEffect } from 'react'
import api from '../api/client'
import type { TerapeutaDetalhe } from '../types/terapeuta'

export function useTerapeutaDetalhe(id: number) {
  const [data, setData] = useState<TerapeutaDetalhe | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get<TerapeutaDetalhe>(`/terapeutas/${id}`)
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [id])

  return { data, loading }
}
