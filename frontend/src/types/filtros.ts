export interface FiltroItem {
  id: number
  nome: string
}

export interface FiltrosResponse {
  nucleos: FiltroItem[]
  abordagens: FiltroItem[]
  decanos: FiltroItem[]
  clinicas: FiltroItem[]
  modalidades: FiltroItem[]
}
