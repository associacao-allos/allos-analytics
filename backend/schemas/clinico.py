from pydantic import BaseModel


class ScoreCount(BaseModel):
    score: int
    count: int


class DimensaoDistribuicao(BaseModel):
    dimensao: str
    distribuicao: list[ScoreCount]


class EvolucaoItem(BaseModel):
    periodo: str
    individual: float | None = None
    interpessoal: float | None = None
    social: float | None = None
    geral: float | None = None


class Satisfacao(BaseModel):
    continuar_terapeuta_pct: float | None = None
    continuar_allos_pct: float | None = None
    qualidade_media: float | None = None


class ORSResponse(BaseModel):
    distribuicao: list[DimensaoDistribuicao]
    evolucao: list[EvolucaoItem]
    satisfacao: Satisfacao


class MotivoRetencao(BaseModel):
    motivo: str | None
    count: int
    pct: float


class GrupoRetencao(BaseModel):
    grupo: str
    taxa_retencao: float


class RetencaoResponse(BaseModel):
    total_pacientes: int
    ativos: int
    em_alta: int
    desistencias: int
    motivos: list[MotivoRetencao]
    tempo_medio_tratamento_dias: float | None = None
    por_grupo: list[GrupoRetencao]
