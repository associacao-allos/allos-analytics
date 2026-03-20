import { useState, useEffect } from 'react'
import api from '../api/client'
import type { Competencias } from '../types/terapeuta'

interface RankingItem {
  nome: string
  score: number
}

interface TerapeutaComp {
  associado_id: number
  nome: string
  scores: Competencias
}

export interface CompetenciasAllData {
  terapeutas: TerapeutaComp[]
  media_geral: Competencias
  rankings: Record<string, RankingItem[]>
}

export function useCompetencias() {
  const [data, setData] = useState<CompetenciasAllData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<CompetenciasAllData>('/competencias')
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [])

  return { data, loading }
}
