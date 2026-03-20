from pydantic import BaseModel


class TrendFinanceiro(BaseModel):
    mes: str
    receita: float
    n_pagamentos: int


class NFSStatus(BaseModel):
    status: str | None
    count: int


class FinanceiroResponse(BaseModel):
    receita_total: float
    receita_mes_atual: float
    ticket_medio: float | None = None
    trend: list[TrendFinanceiro]
    nfs_status: list[NFSStatus]


class TopTerapeutaReceita(BaseModel):
    nome: str
    receita: float
