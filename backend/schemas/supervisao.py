from pydantic import BaseModel
from schemas.dashboard import PctPagamento


class FluxoMes(BaseModel):
    entradas: int
    altas: int
    desistencias: int
    saldo: int


class ConsultasPorPacienteMesCurto(BaseModel):
    mes_atual: float
    mes_anterior: float


class SupervisaoTerapeutaResumo(BaseModel):
    id: int
    nome: str
    pacientes_ativos: int
    consultas_por_paciente_mes: ConsultasPorPacienteMesCurto
    pct_pagamento: PctPagamento = PctPagamento()
    delta_ors_medio: float | None
    fluxo_mes: FluxoMes
    pacientes_em_alerta: int


class MediasGrupo(BaseModel):
    cons_pac_mes: float
    pct_pagamento: float
    delta_ors: float | None


class SupervisaoTerapeutasResponse(BaseModel):
    terapeutas: list[SupervisaoTerapeutaResumo]
    medias_grupo: MediasGrupo


# --- Detalhe: pacientes de um terapeuta ---

class TerapeutaInfo(BaseModel):
    id: int
    nome: str


class ConsultasPorPaciente3Meses(BaseModel):
    mes_atual: float
    mes_anterior: float
    dois_meses_atras: float


class SupervisaoResumoTerapeuta(BaseModel):
    pacientes_ativos: int
    consultas_por_paciente_mes: ConsultasPorPaciente3Meses
    pct_pagamento: PctPagamento = PctPagamento()
    delta_ors_medio: float | None
    fluxo_mes: FluxoMes
    pacientes_consolidados: int
    pct_consolidados: float


class SupervisaoPaciente(BaseModel):
    nome_abreviado: str
    meses_vinculo: int
    consultas_realizadas: int
    consultas_registradas: int
    taxa_comparecimento: float | None
    meses_com_pagamento: int | None
    meses_inadimplente: int | None
    delta_ors: float | None
    ultima_sessao: str | None
    is_alerta: bool
    is_captacao_publica: bool


class TimelineMonth(BaseModel):
    mes: str
    consultas_realizadas: int
    pacientes_pagaram: int


class SupervisaoPacientesResponse(BaseModel):
    terapeuta: TerapeutaInfo
    resumo: SupervisaoResumoTerapeuta
    pacientes: list[SupervisaoPaciente]
    timeline: list[TimelineMonth] = []
