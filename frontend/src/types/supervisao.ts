export interface FluxoMes {
  entradas: number
  altas: number
  desistencias: number
  saldo: number
}

export interface ConsultasPorPacienteMesCurto {
  mes_atual: number
  mes_anterior: number
}

import type { PctPagamento } from './dashboard'

export interface SupervisaoTerapeutaResumo {
  id: number
  nome: string
  pacientes_ativos: number
  consultas_por_paciente_mes: ConsultasPorPacienteMesCurto
  pct_pagamento: PctPagamento
  delta_ors_medio: number | null
  fluxo_mes: FluxoMes
  pacientes_em_alerta: number
}

export interface MediasGrupo {
  cons_pac_mes: number
  pct_pagamento: number
  delta_ors: number | null
}

export interface SupervisaoTerapeutasResponse {
  terapeutas: SupervisaoTerapeutaResumo[]
  medias_grupo: MediasGrupo
}

// --- Detalhe ---

export interface TerapeutaInfo {
  id: number
  nome: string
}

export interface ConsultasPorPaciente3Meses {
  mes_atual: number
  mes_anterior: number
  dois_meses_atras: number
}

export interface SupervisaoResumoTerapeuta {
  pacientes_ativos: number
  consultas_por_paciente_mes: ConsultasPorPaciente3Meses
  pct_pagamento: PctPagamento
  delta_ors_medio: number | null
  fluxo_mes: FluxoMes
  pacientes_consolidados: number
  pct_consolidados: number
}

export interface SupervisaoPaciente {
  nome_abreviado: string
  meses_vinculo: number
  consultas_realizadas: number
  consultas_registradas: number
  taxa_comparecimento: number | null
  meses_com_pagamento: number | null
  meses_inadimplente: number | null
  delta_ors: number | null
  ultima_sessao: string | null
  is_alerta: boolean
  is_captacao_publica: boolean
}

export interface TimelineMonth {
  mes: string
  consultas_realizadas: number
  pacientes_pagaram: number
}

export interface SupervisaoPacientesResponse {
  terapeuta: TerapeutaInfo
  resumo: SupervisaoResumoTerapeuta
  pacientes: SupervisaoPaciente[]
  timeline: TimelineMonth[]
}
