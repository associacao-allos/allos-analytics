from pydantic import BaseModel


class TimelineItem(BaseModel):
    mes: str
    consultas: int = 0
    realizadas: int = 0
    ors_medio: float | None = None
    receita: float = 0.0


class MotivoCount(BaseModel):
    motivo: str | None
    count: int


class Desfechos(BaseModel):
    altas: int = 0
    desistencias: int = 0
    motivos: list[MotivoCount] = []


class ORSDimensoes(BaseModel):
    individual: float | None = None
    interpessoal: float | None = None
    social: float | None = None
    geral: float | None = None


class TerapeutaDetalheResponse(BaseModel):
    id: int
    nome: str
    nucleo: str | None = None
    abordagem: str | None = None
    decano_nome: str | None = None
    modalidade: str | None = None
    pacientes_ativos: int = 0
    pacientes_max: int | None = None
    capacidade_pct: float | None = None
    consultas_total: int = 0
    consultas_realizadas: int = 0
    taxa_realizacao: float = 0.0
    consultas_por_paciente_mes: float = 0.0
    delta_ors_medio: float | None = None
    ors_medio: float | None = None
    receita_total: float = 0.0
    timeline: list[TimelineItem] = []
    desfechos: Desfechos = Desfechos()
    ors_dimensoes: ORSDimensoes = ORSDimensoes()
