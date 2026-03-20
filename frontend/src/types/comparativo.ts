import type { Competencias } from './terapeuta'

export interface GrupoComparativo {
  grupo: string
  n_terapeutas: number
  pacientes_ativos_media: number
  consultas_por_paciente_mes_media: number
  delta_ors_medio: number | null
  receita_media: number
  competencias_medias: Competencias
}

export interface ComparativoResponse {
  grupo_por: string
  grupos: GrupoComparativo[]
}
