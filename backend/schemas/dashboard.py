from pydantic import BaseModel


class TrendItem(BaseModel):
    mes: str
    consultas: int
    receita: float


class ConsultasPorPaciente(BaseModel):
    mes_atual: float
    mes_anterior: float
    dois_meses_atras: float


class FluxoMes(BaseModel):
    entradas: int = 0
    altas: int = 0
    desistencias: int = 0
    saldo: int = 0


class FluxoPacientes(BaseModel):
    mes_atual: FluxoMes = FluxoMes()
    mes_anterior: FluxoMes = FluxoMes()
    dois_meses_atras: FluxoMes = FluxoMes()


class PctPagamento(BaseModel):
    mes_atual: float = 0.0
    mes_anterior: float = 0.0
    dois_meses_atras: float = 0.0
    pacientes_pagaram_mes_atual: int = 0
    pacientes_nao_pagaram_mes_atual: int = 0


class DashboardResponse(BaseModel):
    terapeutas_ativos: int
    pacientes_ativos: int
    consultas_mes_atual: int
    consultas_por_paciente: ConsultasPorPaciente
    delta_ors_medio_global: float
    ors_medio_global: float
    receita_mes_atual: float
    pct_pagamento: PctPagamento = PctPagamento()
    fluxo_pacientes: FluxoPacientes = FluxoPacientes()
    tempo_primeira_sessao_dias: float | None = None
    pacientes_consolidados: int = 0
    pct_consolidados: float = 0.0
    trends: list[TrendItem]
