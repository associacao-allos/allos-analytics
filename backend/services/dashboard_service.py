from sqlalchemy import select, func, extract, text, Date, cast
from sqlalchemy.ext.asyncio import AsyncSession
from models import Terapeuta, Paciente, Consulta, Avaliacao, Pagamento, AltaDesistencia
from services._helpers import (
    delta_ors_subquery, paciente_ativo_filter, paciente_pagamento_filter,
    compute_pct_pagamento_3meses, _month_year_filter,
    SEM_TERAPEUTA_ID, ORIGEM_REENCAMINHAMENTO,
    terapeuta_ids_subquery, scope_filter,
)
from services._cache import cached


@cached("dashboard")
async def get_dashboard_kpis(db: AsyncSession, associado_id: int | None = None) -> dict:
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    ter_ids = terapeuta_ids_subquery(associado_id)

    # Terapeutas ativos
    ter_q = select(func.count()).select_from(Terapeuta).where(Terapeuta.is_active == True)
    if ter_ids is not None:
        ter_q = ter_q.where(scope_filter(Terapeuta.pk_terapeuta, ter_ids))
    terapeutas_ativos = await db.scalar(ter_q)

    # Pacientes ativos
    pac_q = (
        select(func.count())
        .select_from(Paciente)
        .where(paciente_ativo_filter(), scope_filter(Paciente.fk_terapeuta, ter_ids))
    )
    pacientes_ativos = await db.scalar(pac_q) or 0

    # Consultas mes atual
    cons_q = (
        select(
            func.count().label("total"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
        ).where(
            extract("month", Consulta.dat_consulta) == now_month,
            extract("year", Consulta.dat_consulta) == now_year,
            scope_filter(Consulta.fk_terapeuta, ter_ids),
        )
    )
    consultas_result = await db.execute(cons_q)
    row = consultas_result.one()
    consultas_mes = row.total or 0

    # METRICA 1: Cons./pac./mes ultimos 3 meses (1 query)
    cons_3m_q = select(
        func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 0)).label("m0"),
        func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 1)).label("m1"),
        func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 2)).label("m2"),
    ).where(scope_filter(Consulta.fk_terapeuta, ter_ids))
    cons_3m_row = (await db.execute(cons_3m_q)).one()
    pa = max(pacientes_ativos, 1)
    cons_por_pac = {
        "mes_atual": round((cons_3m_row.m0 or 0) / pa, 1),
        "mes_anterior": round((cons_3m_row.m1 or 0) / pa, 1),
        "dois_meses_atras": round((cons_3m_row.m2 or 0) / pa, 1),
    }

    # Delta ORS medio global
    deltas_sub = delta_ors_subquery(by_terapeuta=False, associado_id=associado_id)
    delta_ors = await db.scalar(select(func.avg(deltas_sub.c.delta)))

    # ORS medio absoluto
    ors_q = select(func.avg(Avaliacao.geral)).where(scope_filter(Avaliacao.fk_terapeuta, ter_ids))
    ors_medio = await db.scalar(ors_q)

    # Receita mes atual
    rec_q = select(func.sum(Pagamento.vlr_pago)).where(
        extract("month", Pagamento.dat_pagamento) == now_month,
        extract("year", Pagamento.dat_pagamento) == now_year,
        scope_filter(Pagamento.fk_terapeuta_id, ter_ids),
    )
    receita_mes = await db.scalar(rec_q)

    # METRICA 2: % Pagamento (3 meses)
    pct_pagamento = await compute_pct_pagamento_3meses(db, associado_id=associado_id)

    # Denominador de pagamento para consolidados
    denom_q = (
        select(func.count())
        .select_from(Paciente)
        .where(paciente_ativo_filter(), paciente_pagamento_filter(), scope_filter(Paciente.fk_terapeuta, ter_ids))
    )
    pacientes_ativos_pag = await db.scalar(denom_q) or 0

    # METRICA 3: Fluxo de pacientes (2 queries)
    entradas_q = (
        select(
            func.count().filter(_month_year_filter(Paciente.created_at, 0)).label("m0"),
            func.count().filter(_month_year_filter(Paciente.created_at, 1)).label("m1"),
            func.count().filter(_month_year_filter(Paciente.created_at, 2)).label("m2"),
        ).select_from(Paciente).where(
            Paciente.fk_terapeuta != SEM_TERAPEUTA_ID,
            scope_filter(Paciente.fk_terapeuta, ter_ids),
        )
    )
    entradas_row = (await db.execute(entradas_q)).one()

    ad_q = select(
        func.count().filter(AltaDesistencia.alta_desistencia == "alta", _month_year_filter(AltaDesistencia.dat_sessao, 0)).label("a0"),
        func.count().filter(AltaDesistencia.alta_desistencia == "desistencia", _month_year_filter(AltaDesistencia.dat_sessao, 0)).label("d0"),
        func.count().filter(AltaDesistencia.alta_desistencia == "alta", _month_year_filter(AltaDesistencia.dat_sessao, 1)).label("a1"),
        func.count().filter(AltaDesistencia.alta_desistencia == "desistencia", _month_year_filter(AltaDesistencia.dat_sessao, 1)).label("d1"),
        func.count().filter(AltaDesistencia.alta_desistencia == "alta", _month_year_filter(AltaDesistencia.dat_sessao, 2)).label("a2"),
        func.count().filter(AltaDesistencia.alta_desistencia == "desistencia", _month_year_filter(AltaDesistencia.dat_sessao, 2)).label("d2"),
    ).where(scope_filter(AltaDesistencia.fk_terapeuta, ter_ids))
    ad_row = (await db.execute(ad_q)).one()

    fluxo = {}
    for i, key in [(0, "mes_atual"), (1, "mes_anterior"), (2, "dois_meses_atras")]:
        e = getattr(entradas_row, f"m{i}") or 0
        a = getattr(ad_row, f"a{i}") or 0
        d = getattr(ad_row, f"d{i}") or 0
        fluxo[key] = {"entradas": e, "altas": a, "desistencias": d, "saldo": e - a - d}

    # METRICA 4: Tempo ate 1a sessao
    first_consulta_q = (
        select(
            Consulta.fk_paciente,
            func.min(Consulta.dat_consulta).label("primeira_consulta"),
        )
        .where(Consulta.is_realizado == True, scope_filter(Consulta.fk_terapeuta, ter_ids))
        .group_by(Consulta.fk_paciente)
        .subquery()
    )

    tempo_avg = await db.scalar(
        select(
            func.avg(first_consulta_q.c.primeira_consulta - cast(Paciente.created_at, Date))
        )
        .select_from(Paciente)
        .join(first_consulta_q, Paciente.pk_paciente == first_consulta_q.c.fk_paciente)
        .where(
            Paciente.created_at >= func.current_date() - text("interval '3 months'"),
            Paciente.origem_paciente != ORIGEM_REENCAMINHAMENTO,
            scope_filter(Paciente.fk_terapeuta, ter_ids),
        )
    )

    # METRICA 5: Pacientes consolidados
    consolidados_sub = (
        select(Pagamento.fk_paciente_id)
        .join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id)
        .where(
            paciente_ativo_filter(), paciente_pagamento_filter(),
            scope_filter(Paciente.fk_terapeuta, ter_ids),
        )
        .group_by(Pagamento.fk_paciente_id)
        .having(
            func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))) >= 2
        )
        .subquery()
    )
    pacientes_consolidados = await db.scalar(
        select(func.count()).select_from(consolidados_sub)
    ) or 0
    pct_consolidados = round(pacientes_consolidados / max(pacientes_ativos_pag, 1) * 100, 1)

    # Trends ultimos 12 meses
    month_trunc = func.date_trunc("month", Consulta.dat_consulta)
    trends_query = (
        select(
            func.to_char(month_trunc, "YYYY-MM").label("mes"),
            func.count().label("consultas"),
        )
        .where(
            Consulta.dat_consulta >= func.current_date() - text("interval '12 months'"),
            scope_filter(Consulta.fk_terapeuta, ter_ids),
        )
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
        .where(
            Pagamento.dat_pagamento >= func.current_date() - text("interval '12 months'"),
            scope_filter(Pagamento.fk_terapeuta_id, ter_ids),
        )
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
        "pacientes_ativos": pacientes_ativos,
        "consultas_mes_atual": consultas_mes,
        "consultas_por_paciente": cons_por_pac,
        "delta_ors_medio_global": round(float(delta_ors or 0), 2),
        "ors_medio_global": round(float(ors_medio or 0), 2),
        "receita_mes_atual": float(receita_mes or 0),
        "pct_pagamento": pct_pagamento,
        "fluxo_pacientes": fluxo,
        "tempo_primeira_sessao_dias": round(float(tempo_avg), 1) if tempo_avg is not None else None,
        "pacientes_consolidados": pacientes_consolidados,
        "pct_consolidados": pct_consolidados,
        "trends": trends,
    }
