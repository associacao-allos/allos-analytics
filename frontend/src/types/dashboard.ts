export interface TrendItem {
  mes: string
  consultas: number
  receita: number
}

export interface ConsultasPorPaciente {
  mes_atual: number
  mes_anterior: number
  dois_meses_atras: number
}

export interface FluxoMes {
  entradas: number
  altas: number
  desistencias: number
  saldo: number
}

export interface FluxoPacientes {
  mes_atual: FluxoMes
  mes_anterior: FluxoMes
  dois_meses_atras: FluxoMes
}

export interface PctPagamento {
  mes_atual: number
  mes_anterior: number
  dois_meses_atras: number
  pacientes_pagaram_mes_atual: number
  pacientes_nao_pagaram_mes_atual: number
}

export interface DashboardData {
  terapeutas_ativos: number
  pacientes_ativos: number
  consultas_mes_atual: number
  consultas_por_paciente: ConsultasPorPaciente
  delta_ors_medio_global: number
  ors_medio_global: number
  receita_mes_atual: number
  pct_pagamento: PctPagamento
  fluxo_pacientes: FluxoPacientes
  tempo_primeira_sessao_dias: number | null
  pacientes_consolidados: number
  pct_consolidados: number
  trends: TrendItem[]
}
