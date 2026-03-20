export interface TrendItem {
  mes: string
  consultas: number
  receita: number
}

export interface DashboardData {
  terapeutas_ativos: number
  pacientes_ativos: number
  consultas_mes_atual: number
  consultas_por_paciente_mes: number
  delta_ors_medio_global: number
  ors_medio_global: number
  receita_mes_atual: number
  trends: TrendItem[]
}
