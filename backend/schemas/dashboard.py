from pydantic import BaseModel


class TrendItem(BaseModel):
    mes: str
    consultas: int
    receita: float


class DashboardResponse(BaseModel):
    terapeutas_ativos: int
    pacientes_ativos: int
    consultas_mes_atual: int
    consultas_por_paciente_mes: float
    delta_ors_medio_global: float
    ors_medio_global: float
    receita_mes_atual: float
    trends: list[TrendItem]
