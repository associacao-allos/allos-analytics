from pydantic import BaseModel
from schemas.terapeuta_detalhe import Competencias


class HistoricoCompetencia(BaseModel):
    data: str
    scores: Competencias


class CompetenciasResponse(BaseModel):
    terapeuta_id: int
    nome: str
    scores: Competencias
    media_geral: Competencias
    historico: list[HistoricoCompetencia] = []


class TerapeutaCompetencias(BaseModel):
    associado_id: int
    nome: str
    scores: Competencias


class RankingItem(BaseModel):
    nome: str
    score: float


class CompetenciasAllResponse(BaseModel):
    terapeutas: list[TerapeutaCompetencias]
    media_geral: Competencias
    rankings: dict[str, list[RankingItem]]
