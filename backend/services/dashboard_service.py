from sqlalchemy import select, func, extract, text
from sqlalchemy.ext.asyncio import AsyncSession
from models import Terapeuta, Paciente, Consulta, Avaliacao, Pagamento
from services._helpers import delta_ors_subquery


async def get_dashboard_kpis(db: AsyncSession) -> dict:
    # Terapeutas ativos
    terapeutas_ativos = await db.scalar(
        select(func.count()).select_from(Terapeuta).where(Terapeuta.is_active == True)
    )

    # Pacientes ativos = pacientes cujo fk_terapeuta aponta para terapeuta ativo
    pacientes_ativos = await db.scalar(
        select(func.count())
        .select_from(Paciente)
        .join(Terapeuta, Paciente.fk_terapeuta == Terapeuta.pk_terapeuta)
        .where(Terapeuta.is_active == True)
    )

    # Consultas mês atual
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    consultas_result = await db.execute(
        select(
            func.count().label("total"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
        ).where(
            extract("month", Consulta.dat_consulta) == now_month,
            extract("year", Consulta.dat_consulta) == now_year,
        )
    )
    row = consultas_result.one()
    consultas_mes = row.total or 0
    realizadas_mes = row.realizadas or 0

    # Consultas por paciente por mês (produtividade)
    consultas_por_paciente_mes = round(
        realizadas_mes / max(pacientes_ativos or 1, 1), 1
    )

    # Delta ORS médio global
    deltas_sub = delta_ors_subquery(by_terapeuta=False)
    delta_ors = await db.scalar(select(func.avg(deltas_sub.c.delta)))

    # ORS médio absoluto (secundário)
    ors_medio = await db.scalar(select(func.avg(Avaliacao.geral)))

    # Receita mês atual
    receita_mes = await db.scalar(
        select(func.sum(Pagamento.vlr_pago)).where(
            extract("month", Pagamento.dat_pagamento) == now_month,
            extract("year", Pagamento.dat_pagamento) == now_year,
        )
    )

    # Trends últimos 12 meses
    month_trunc = func.date_trunc("month", Consulta.dat_consulta)
    trends_query = (
        select(
            func.to_char(month_trunc, "YYYY-MM").label("mes"),
            func.count().label("consultas"),
        )
        .where(Consulta.dat_consulta >= func.current_date() - text("interval '12 months'"))
        .group_by(month_trunc)
        .order_by(month_trunc)
    )
    consultas_trends = await db.execute(trends_query)
    consultas_by_month = {r.mes: r.consultas for r in consultas_trends.all()}

    pag_month_trunc = func.date_trunc("month", Pagamento.dat_pagamento)
    receita_trends_query = (
        select(
            func.to_char(pag_month_trunc, "YYYY-MM").label("mes"),
            func.coalesce(func.sum(Pagamento.vlr_pago), 0).label("receita"),
        )
        .where(Pagamento.dat_pagamento >= func.current_date() - text("interval '12 months'"))
        .group_by(pag_month_trunc)
        .order_by(pag_month_trunc)
    )
    receita_trends = await db.execute(receita_trends_query)
    receita_by_month = {r.mes: float(r.receita) for r in receita_trends.all()}

    all_months = sorted(set(list(consultas_by_month.keys()) + list(receita_by_month.keys())))
    trends = [
        {
            "mes": m,
            "consultas": consultas_by_month.get(m, 0),
            "receita": receita_by_month.get(m, 0.0),
        }
        for m in all_months
    ]

    return {
        "terapeutas_ativos": terapeutas_ativos or 0,
        "pacientes_ativos": pacientes_ativos or 0,
        "consultas_mes_atual": consultas_mes,
        "consultas_por_paciente_mes": consultas_por_paciente_mes,
        "delta_ors_medio_global": round(float(delta_ors or 0), 2),
        "ors_medio_global": round(float(ors_medio or 0), 2),
        "receita_mes_atual": float(receita_mes or 0),
        "trends": trends,
    }
