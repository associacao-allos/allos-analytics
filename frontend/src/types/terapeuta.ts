import type { ConsultasPorPaciente, FluxoPacientes } from './dashboard'

export interface TerapeutaResumo {
  id: number
  nome: string
  nucleo: string | null
  abordagem: string | null
  decano_nome: string | null
  pacientes_ativos: number
  consultas_total: number
  consultas_realizadas: number
  consultas_por_paciente: ConsultasPorPaciente
  delta_ors_medio: number | null
  pct_pagamento_mes: number
  pacientes_pagaram: number
  pacientes_nao_pagaram: number
  pacientes_consolidados: number
  pct_consolidados: number
}

export interface TerapeutasResponse {
  terapeutas: TerapeutaResumo[]
}

export interface ORSDimensoes {
  individual: number | null
  interpessoal: number | null
  social: number | null
  geral: number | null
}

export interface MotivoCount {
  motivo: string | null
  count: number
}

export interface Desfechos {
  altas: number
  desistencias: number
  motivos: MotivoCount[]
}

export interface TimelineItem {
  mes: string
  consultas: number
  realizadas: number
  ors_medio: number | null
  receita: number
}

export interface TerapeutaDetalhe {
  id: number
  nome: string
  nucleo: string | null
  abordagem: string | null
  decano_nome: string | null
  modalidade: string | null
  pacientes_ativos: number
  pacientes_max: number | null
  capacidade_pct: number | null
  consultas_total: number
  consultas_realizadas: number
  taxa_realizacao: number
  consultas_por_paciente: ConsultasPorPaciente
  delta_ors_medio: number | null
  ors_medio: number | null
  receita_total: number
  pct_pagamento_mes: number
  pacientes_pagaram: number
  pacientes_nao_pagaram: number
  fluxo_pacientes: FluxoPacientes
  tempo_primeira_sessao_dias: number | null
  pacientes_consolidados: number
  pct_consolidados: number
  timeline: TimelineItem[]
  desfechos: Desfechos
  ors_dimensoes: ORSDimensoes
}
