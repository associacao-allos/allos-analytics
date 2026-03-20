from pydantic import BaseModel
from schemas.terapeuta_detalhe import Competencias


class GrupoMetricas(BaseModel):
    grupo: str
    n_terapeutas: int = 0
    pacientes_ativos_media: float = 0.0
    consultas_por_paciente_mes_media: float = 0.0
    delta_ors_medio: float | None = None
    receita_media: float = 0.0
    competencias_medias: Competencias = Competencias()


class ComparativoResponse(BaseModel):
    grupo_por: str
    grupos: list[GrupoMetricas]
