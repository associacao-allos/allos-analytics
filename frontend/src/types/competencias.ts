import type { Competencias } from './terapeuta'

export interface HistoricoCompetencia {
  data: string
  scores: Competencias
}

export interface CompetenciasResponse {
  terapeuta_id: number
  nome: string
  scores: Competencias
  media_geral: Competencias
  historico: HistoricoCompetencia[]
}
