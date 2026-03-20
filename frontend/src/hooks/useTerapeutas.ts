import { useState, useEffect } from 'react'
import api from '../api/client'
import type { TerapeutaResumo } from '../types/terapeuta'

export function useTerapeutas() {
  const [data, setData] = useState<TerapeutaResumo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/terapeutas')
      .then((r) => setData(r.data.terapeutas))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading }
}
