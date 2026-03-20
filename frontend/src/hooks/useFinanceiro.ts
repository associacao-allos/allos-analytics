import { useState, useEffect } from 'react'
import api from '../api/client'

interface TrendFinanceiro {
  mes: string
  receita: number
  n_pagamentos: number
}

interface NFSStatus {
  status: string | null
  count: number
}

export interface FinanceiroData {
  receita_total: number
  receita_mes_atual: number
  ticket_medio: number | null
  trend: TrendFinanceiro[]
  nfs_status: NFSStatus[]
}

interface TopTerapeutaReceita {
  nome: string
  receita: number
}

export function useFinanceiro() {
  const [data, setData] = useState<FinanceiroData | null>(null)
  const [topTerapeutas, setTopTerapeutas] = useState<TopTerapeutaReceita[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get<FinanceiroData>('/financeiro'),
      api.get<TopTerapeutaReceita[]>('/financeiro/top-terapeutas'),
    ])
      .then(([fin, top]) => {
        setData(fin.data)
        setTopTerapeutas(top.data)
      })
      .finally(() => setLoading(false))
  }, [])

  return { data, topTerapeutas, loading }
}
