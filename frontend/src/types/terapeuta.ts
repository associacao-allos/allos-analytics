export interface TerapeutaResumo {
  id: number
  nome: string
  nucleo: string | null
  abordagem: string | null
  decano_nome: string | null
  pacientes_ativos: number
  consultas_total: number
  consultas_realizadas: number
  consultas_por_paciente_mes: number
  delta_ors_medio: number | null
}

export interface TerapeutasResponse {
  terapeutas: TerapeutaResumo[]
}

export interface Competencias {
  estagio_mudanca: number | null
  estrutura: number | null
  encerramento: number | null
  acolhimento: number | null
  seguranca_terapeuta: number | null
  seguranca_metodo: number | null
  aprofundar: number | null
  hipoteses: number | null
  interpretacao: number | null
  frase_timing: number | null
  corpo_setting: number | null
  insight_potencia: number | null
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
  consultas_por_paciente_mes: number
  delta_ors_medio: number | null
  ors_medio: number | null
  receita_total: number
  timeline: TimelineItem[]
  competencias: Competencias
  desfechos: Desfechos
  ors_dimensoes: ORSDimensoes
}
