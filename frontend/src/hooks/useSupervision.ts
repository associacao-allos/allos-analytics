import { useState, useEffect, useCallback } from 'react'
import api from '../api/client'
import type { SupervisaoTerapeutaResumo, SupervisaoPacientesResponse } from '../types/supervisao'

export function useSupervisionTerapeutas() {
  const [data, setData] = useState<SupervisaoTerapeutaResumo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/supervisao/terapeutas')
      .then((r) => setData(r.data.terapeutas))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading }
}

export function useSupervisionPacientes(terapeutaId: number) {
  const [data, setData] = useState<SupervisaoPacientesResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback((id: number) => {
    setData(null)
    setLoading(true)
    api.get<SupervisaoPacientesResponse>(`/supervisao/terapeutas/${id}/pacientes`)
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchData(terapeutaId)
  }, [terapeutaId, fetchData])

  return { data, loading }
}
