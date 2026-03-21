from pydantic import BaseModel
from schemas.dashboard import ConsultasPorPaciente, FluxoPacientes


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
    consultas_por_paciente: ConsultasPorPaciente = ConsultasPorPaciente(mes_atual=0, mes_anterior=0, dois_meses_atras=0)
    delta_ors_medio: float | None = None
    ors_medio: float | None = None
    receita_total: float = 0.0
    pct_pagamento_mes: float = 0.0
    pacientes_pagaram: int = 0
    pacientes_nao_pagaram: int = 0
    fluxo_pacientes: FluxoPacientes = FluxoPacientes()
    tempo_primeira_sessao_dias: float | None = None
    pacientes_consolidados: int = 0
    pct_consolidados: float = 0.0
    timeline: list[TimelineItem] = []
    desfechos: Desfechos = Desfechos()
    ors_dimensoes: ORSDimensoes = ORSDimensoes()
