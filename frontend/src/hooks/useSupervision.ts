import { useState, useEffect, useCallback } from 'react'
import api from '../api/client'
import type { SupervisaoTerapeutaResumo, SupervisaoTerapeutasResponse, SupervisaoPacientesResponse, MediasGrupo } from '../types/supervisao'

export function useSupervisionTerapeutas() {
  const [data, setData] = useState<SupervisaoTerapeutaResumo[]>([])
  const [medias, setMedias] = useState<MediasGrupo>({ cons_pac_mes: 0, pct_pagamento: 0, delta_ors: null })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<SupervisaoTerapeutasResponse>('/supervisao/terapeutas')
      .then((r) => {
        setData(r.data.terapeutas)
        setMedias(r.data.medias_grupo)
      })
      .finally(() => setLoading(false))
  }, [])

  return { data, medias, loading }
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
