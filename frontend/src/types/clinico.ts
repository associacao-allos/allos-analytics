export interface ScoreCount {
  score: number
  count: number
}

export interface OrsDistribuicao {
  dimensao: string
  distribuicao: ScoreCount[]
}

export interface OrsEvolucao {
  periodo: string
  individual: number | null
  interpessoal: number | null
  social: number | null
  geral: number | null
}

export interface Satisfacao {
  continuar_terapeuta_pct: number | null
  continuar_allos_pct: number | null
  qualidade_media: number | null
}

export interface OrsResponse {
  distribuicao: OrsDistribuicao[]
  evolucao: OrsEvolucao[]
  satisfacao: Satisfacao
}

export interface MotivoRetencao {
  motivo: string | null
  count: number
  pct: number
}

export interface GrupoRetencao {
  grupo: string
  taxa_retencao: number
}

export interface RetencaoResponse {
  total_pacientes: number
  ativos: number
  em_alta: number
  desistencias: number
  motivos: MotivoRetencao[]
  tempo_medio_tratamento_dias: number | null
  por_grupo: GrupoRetencao[]
}
