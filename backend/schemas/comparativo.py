from pydantic import BaseModel


class GrupoMetricas(BaseModel):
    grupo: str
    n_terapeutas: int = 0
    pacientes_ativos_media: float = 0.0
    consultas_por_paciente_mes_media: float = 0.0
    delta_ors_medio: float | None = None
    receita_media: float = 0.0


class ComparativoResponse(BaseModel):
    grupo_por: str
    grupos: list[GrupoMetricas]
