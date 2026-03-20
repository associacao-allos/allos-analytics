import { useState, useEffect } from 'react'
import api from '../api/client'
import type { RetencaoResponse } from '../types/clinico'

export function useRetencao() {
  const [data, setData] = useState<RetencaoResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<RetencaoResponse>('/clinico/retencao')
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading }
}
