from pydantic import BaseModel


class TerapeutaResumo(BaseModel):
    id: int
    nome: str
    nucleo: str | None = None
    abordagem: str | None = None
    decano_nome: str | None = None
    pacientes_ativos: int = 0
    consultas_total: int = 0
    consultas_realizadas: int = 0
    consultas_por_paciente_mes: float = 0.0
    delta_ors_medio: float | None = None


class TerapeutasResponse(BaseModel):
    terapeutas: list[TerapeutaResumo]
