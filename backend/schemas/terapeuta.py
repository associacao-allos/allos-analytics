from pydantic import BaseModel
from schemas.dashboard import ConsultasPorPaciente


class TerapeutaResumo(BaseModel):
    id: int
    nome: str
    nucleo: str | None = None
    abordagem: str | None = None
    decano_nome: str | None = None
    pacientes_ativos: int = 0
    consultas_total: int = 0
    consultas_realizadas: int = 0
    consultas_por_paciente: ConsultasPorPaciente = ConsultasPorPaciente(mes_atual=0, mes_anterior=0, dois_meses_atras=0)
    delta_ors_medio: float | None = None
    pct_pagamento_mes: float = 0.0
    pacientes_pagaram: int = 0
    pacientes_nao_pagaram: int = 0
    pacientes_consolidados: int = 0
    pct_consolidados: float = 0.0


class TerapeutasResponse(BaseModel):
    terapeutas: list[TerapeutaResumo]
