from sqlalchemy import select, func, extract, text, case, literal
from sqlalchemy.ext.asyncio import AsyncSession
from models import (
    Terapeuta, Associado, Paciente, Consulta, Pagamento, Avaliacao, AltaDesistencia,
)
from services._helpers import (
    paciente_ativo_filter, paciente_pagamento_filter, compute_pct_pagamento_3meses,
    delta_ors_subquery, _month_year_filter, SEM_TERAPEUTA_ID, CAPTACOES_IGNORAR_PAGAMENTO,
)
from services._cache import cached


@cached("supervisao")
async def get_supervisao_terapeutas(db: AsyncSession, associado_id: int | None = None) -> list[dict]:
    """Lista de terapeutas ativos com métricas resumidas para supervisão."""

    # Pacientes ativos por terapeuta
    pac_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("pacientes_ativos"),
        )
        .where(paciente_ativo_filter())
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Pacientes ativos excl. Prefeitura (denominador financeiro)
    pac_pag_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("pacientes_ativos_pag"),
        )
        .where(paciente_ativo_filter(), paciente_pagamento_filter())
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Consultas realizadas mês atual e anterior
    def _cons_mes(months_ago: int):
        target = func.current_date() - text(f"interval '{months_ago} months'")
        return (
            select(
                Consulta.fk_terapeuta,
                func.count().filter(Consulta.is_realizado == True).label("realizadas"),
            )
            .where(
                extract("month", Consulta.dat_consulta) == extract("month", target),
                extract("year", Consulta.dat_consulta) == extract("year", target),
            )
            .group_by(Consulta.fk_terapeuta)
            .subquery()
        )

    cons_m0 = _cons_mes(0)
    cons_m1 = _cons_mes(1)

    # Delta ORS médio por terapeuta
    delta_sub = delta_ors_subquery(by_terapeuta=True)

    # Pagamento por terapeuta (3 meses, excl. Prefeitura)
    def _pag_mes(months_ago: int, suffix: str):
        target = func.current_date() - text(f"interval '{months_ago} months'")
        return (
            select(
                Pagamento.fk_terapeuta_id.label("fk_terapeuta"),
                func.count(func.distinct(Pagamento.fk_paciente_id)).label(f"pagaram_{suffix}"),
            )
            .join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id)
            .where(
                extract("month", Pagamento.dat_pagamento) == extract("month", target),
                extract("year", Pagamento.dat_pagamento) == extract("year", target),
                paciente_pagamento_filter(),
            )
            .group_by(Pagamento.fk_terapeuta_id)
            .subquery()
        )

    pag_m0 = _pag_mes(0, "m0")
    pag_m1 = _pag_mes(1, "m1")
    pag_m2 = _pag_mes(2, "m2")

    # Fluxo mês atual
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    # Fluxo mês atual: entradas
    entradas_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("entradas"),
        )
        .where(
            extract("month", Paciente.created_at) == now_month,
            extract("year", Paciente.created_at) == now_year,
        )
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Fluxo mês atual: altas e desistências
    fluxo_sub = (
        select(
            AltaDesistencia.fk_terapeuta,
            func.count().filter(AltaDesistencia.alta_desistencia == "alta").label("altas"),
            func.count().filter(AltaDesistencia.alta_desistencia == "desistencia").label("desistencias"),
        )
        .where(
            extract("month", AltaDesistencia.dat_sessao) == now_month,
            extract("year", AltaDesistencia.dat_sessao) == now_year,
        )
        .group_by(AltaDesistencia.fk_terapeuta)
        .subquery()
    )

    # Pacientes em alerta por terapeuta
    # Alerta = meses_inadimplente >= 3 OR delta_ors < 0
    # meses_inadimplente = months_diff(created_at, now) - months_com_pagamento
    delta_per_patient = delta_ors_subquery(by_terapeuta=False)  # per patient+terapeuta

    # Meses com pagamento por paciente (excl. Prefeitura)
    pag_meses_sub = (
        select(
            Pagamento.fk_paciente_id,
            func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))).label("meses_pag"),
        )
        .group_by(Pagamento.fk_paciente_id)
        .subquery()
    )

    # Build alert subquery: for each active patient, check if inadimplente >= 3 or delta < 0
    meses_vinculo_expr = func.greatest(
        func.extract("year", func.age(func.current_date(), Paciente.created_at)) * 12
        + func.extract("month", func.age(func.current_date(), Paciente.created_at)),
        literal(0),
    )

    is_captacao_publica = Paciente.fk_captacao.in_(CAPTACOES_IGNORAR_PAGAMENTO)

    meses_inadimpl_expr = case(
        (is_captacao_publica, None),
        else_=meses_vinculo_expr - func.coalesce(pag_meses_sub.c.meses_pag, 0),
    )

    alerta_condition = (
        (meses_inadimpl_expr >= 3)
        | (delta_per_patient.c.delta < 0)
    )

    alerta_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().filter(alerta_condition).label("em_alerta"),
        )
        .outerjoin(pag_meses_sub, Paciente.pk_paciente == pag_meses_sub.c.fk_paciente_id)
        .outerjoin(
            delta_per_patient,
            (Paciente.pk_paciente == delta_per_patient.c.fk_paciente)
            & (Paciente.fk_terapeuta == delta_per_patient.c.fk_terapeuta),
        )
        .where(paciente_ativo_filter())
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Main query
    query = (
        select(
            Terapeuta.pk_terapeuta,
            Associado.nome,
            func.coalesce(pac_sub.c.pacientes_ativos, 0).label("pacientes_ativos"),
            func.coalesce(pac_pag_sub.c.pacientes_ativos_pag, 0).label("pacientes_ativos_pag"),
            func.coalesce(cons_m0.c.realizadas, 0).label("realizadas_m0"),
            func.coalesce(cons_m1.c.realizadas, 0).label("realizadas_m1"),
            delta_sub.c.delta_ors_medio,
            func.coalesce(pag_m0.c.pagaram_m0, 0).label("pagaram_m0"),
            func.coalesce(pag_m1.c.pagaram_m1, 0).label("pagaram_m1"),
            func.coalesce(pag_m2.c.pagaram_m2, 0).label("pagaram_m2"),
            func.coalesce(entradas_sub.c.entradas, 0).label("entradas"),
            func.coalesce(fluxo_sub.c.altas, 0).label("altas"),
            func.coalesce(fluxo_sub.c.desistencias, 0).label("desistencias"),
            func.coalesce(alerta_sub.c.em_alerta, 0).label("em_alerta"),
        )
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .outerjoin(pac_sub, Terapeuta.pk_terapeuta == pac_sub.c.fk_terapeuta)
        .outerjoin(pac_pag_sub, Terapeuta.pk_terapeuta == pac_pag_sub.c.fk_terapeuta)
        .outerjoin(cons_m0, Terapeuta.pk_terapeuta == cons_m0.c.fk_terapeuta)
        .outerjoin(cons_m1, Terapeuta.pk_terapeuta == cons_m1.c.fk_terapeuta)
        .outerjoin(delta_sub, Terapeuta.pk_terapeuta == delta_sub.c.fk_terapeuta)
        .outerjoin(pag_m0, Terapeuta.pk_terapeuta == pag_m0.c.fk_terapeuta)
        .outerjoin(pag_m1, Terapeuta.pk_terapeuta == pag_m1.c.fk_terapeuta)
        .outerjoin(pag_m2, Terapeuta.pk_terapeuta == pag_m2.c.fk_terapeuta)
        .outerjoin(entradas_sub, Terapeuta.pk_terapeuta == entradas_sub.c.fk_terapeuta)
        .outerjoin(fluxo_sub, Terapeuta.pk_terapeuta == fluxo_sub.c.fk_terapeuta)
        .outerjoin(alerta_sub, Terapeuta.pk_terapeuta == alerta_sub.c.fk_terapeuta)
        .where(
            Terapeuta.is_active == True,
            Terapeuta.pk_terapeuta != SEM_TERAPEUTA_ID,
            *([Terapeuta.fk_decano == associado_id] if associado_id is not None else []),
        )
        .order_by(Associado.nome)
    )

    result = await db.execute(query)
    rows = result.all()

    terapeutas = []
    # Accumulators for group averages
    sum_cons_pac = 0.0
    sum_pct_pag = 0.0
    ors_vals: list[float] = []
    n = 0

    for r in rows:
        pac = r.pacientes_ativos or 0
        pac_pag = r.pacientes_ativos_pag or 0
        pagaram_m0 = r.pagaram_m0 or 0
        pagaram_m1 = r.pagaram_m1 or 0
        pagaram_m2 = r.pagaram_m2 or 0
        entradas = r.entradas or 0
        altas = r.altas or 0
        desistencias = r.desistencias or 0

        cons_pac_ant = round((r.realizadas_m1 or 0) / max(pac, 1), 1)
        pct_pag_ant = round(pagaram_m1 / max(pac_pag, 1) * 100, 1)

        # Accumulate for averages
        if pac > 0:
            sum_cons_pac += cons_pac_ant
            sum_pct_pag += pct_pag_ant
            n += 1
        if r.delta_ors_medio is not None:
            ors_vals.append(float(r.delta_ors_medio))

        terapeutas.append({
            "id": r.pk_terapeuta,
            "nome": r.nome,
            "pacientes_ativos": pac,
            "consultas_por_paciente_mes": {
                "mes_atual": round((r.realizadas_m0 or 0) / max(pac, 1), 1),
                "mes_anterior": cons_pac_ant,
            },
            "pct_pagamento": {
                "mes_atual": round(pagaram_m0 / max(pac_pag, 1) * 100, 1),
                "mes_anterior": pct_pag_ant,
                "dois_meses_atras": round(pagaram_m2 / max(pac_pag, 1) * 100, 1),
                "pacientes_pagaram_mes_atual": pagaram_m0,
                "pacientes_nao_pagaram_mes_atual": max(pac_pag - pagaram_m0, 0),
            },
            "delta_ors_medio": round(float(r.delta_ors_medio), 2) if r.delta_ors_medio is not None else None,
            "fluxo_mes": {
                "entradas": entradas,
                "altas": altas,
                "desistencias": desistencias,
                "saldo": entradas - altas - desistencias,
            },
            "pacientes_em_alerta": r.em_alerta or 0,
        })

    # Compute group averages
    medias_grupo = {
        "cons_pac_mes": round(sum_cons_pac / max(n, 1), 1),
        "pct_pagamento": round(sum_pct_pag / max(n, 1), 1),
        "delta_ors": round(sum(ors_vals) / max(len(ors_vals), 1), 2) if ors_vals else None,
    }

    return {"terapeutas": terapeutas, "medias_grupo": medias_grupo}


@cached("supervisao")
async def get_supervisao_pacientes(db: AsyncSession, terapeuta_id: int, associado_id: int | None = None) -> dict | None:
    """Detalhe de um terapeuta com lista de pacientes e métricas individuais."""

    # Validar terapeuta (e ownership se decano)
    ter_q = (
        select(Terapeuta.pk_terapeuta, Associado.nome)
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .where(
            Terapeuta.pk_terapeuta == terapeuta_id,
            Terapeuta.is_active == True,
            Terapeuta.pk_terapeuta != SEM_TERAPEUTA_ID,
            *([Terapeuta.fk_decano == associado_id] if associado_id is not None else []),
        )
    )
    ter_row = (await db.execute(ter_q)).first()

    if ter_row is None:
        return None

    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    # --- Resumo do terapeuta ---
    # % Pagamento (3 meses)
    pct_pagamento = await compute_pct_pagamento_3meses(db, terapeuta_id=terapeuta_id)
    pac_ativos = await db.scalar(
        select(func.count()).select_from(Paciente)
        .where(Paciente.fk_terapeuta == terapeuta_id, paciente_ativo_filter())
    ) or 0

    pac_ativos_pag = await db.scalar(
        select(func.count()).select_from(Paciente)
        .where(Paciente.fk_terapeuta == terapeuta_id, paciente_pagamento_filter())
    ) or 0

    # Cons./pac./mês (3 meses — 1 query)
    cons_3m_row = (await db.execute(
        select(
            func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 0)).label("m0"),
            func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 1)).label("m1"),
            func.count().filter(Consulta.is_realizado == True, _month_year_filter(Consulta.dat_consulta, 2)).label("m2"),
        ).where(Consulta.fk_terapeuta == terapeuta_id)
    )).one()
    pa = max(pac_ativos, 1)
    cons_por_pac = {
        "mes_atual": round((cons_3m_row.m0 or 0) / pa, 1),
        "mes_anterior": round((cons_3m_row.m1 or 0) / pa, 1),
        "dois_meses_atras": round((cons_3m_row.m2 or 0) / pa, 1),
    }

    # Delta ORS médio
    delta_sub = delta_ors_subquery(by_terapeuta=True)
    delta_ors = await db.scalar(
        select(delta_sub.c.delta_ors_medio).where(delta_sub.c.fk_terapeuta == terapeuta_id)
    )

    # Fluxo mês atual
    entradas = await db.scalar(
        select(func.count()).select_from(Paciente).where(
            Paciente.fk_terapeuta == terapeuta_id,
            extract("month", Paciente.created_at) == now_month,
            extract("year", Paciente.created_at) == now_year,
        )
    ) or 0

    alta_row = (await db.execute(
        select(
            func.count().filter(AltaDesistencia.alta_desistencia == "alta").label("altas"),
            func.count().filter(AltaDesistencia.alta_desistencia == "desistencia").label("desistencias"),
        ).where(
            AltaDesistencia.fk_terapeuta == terapeuta_id,
            extract("month", AltaDesistencia.dat_sessao) == now_month,
            extract("year", AltaDesistencia.dat_sessao) == now_year,
        )
    )).one()
    altas = alta_row.altas or 0
    desistencias = alta_row.desistencias or 0

    # Pacientes consolidados
    consolidados_sub = (
        select(Pagamento.fk_paciente_id)
        .join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id)
        .where(
            Paciente.fk_terapeuta == terapeuta_id,
            paciente_pagamento_filter(),
        )
        .group_by(Pagamento.fk_paciente_id)
        .having(func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))) >= 2)
        .subquery()
    )
    pacientes_consolidados = await db.scalar(
        select(func.count()).select_from(consolidados_sub)
    ) or 0
    pct_consolidados = round(pacientes_consolidados / max(pac_ativos_pag, 1) * 100, 1)

    # --- Lista de pacientes ---
    # Delta ORS per patient (not grouped by terapeuta)
    delta_pac = delta_ors_subquery(by_terapeuta=False)

    # Consultas por paciente
    cons_pac_sub = (
        select(
            Consulta.fk_paciente,
            func.count().label("registradas"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
            func.max(Consulta.dat_consulta).filter(Consulta.is_realizado == True).label("ultima_sessao"),
        )
        .where(Consulta.fk_terapeuta == terapeuta_id)
        .group_by(Consulta.fk_paciente)
        .subquery()
    )

    # Meses com pagamento por paciente
    pag_meses_sub = (
        select(
            Pagamento.fk_paciente_id,
            func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))).label("meses_pag"),
        )
        .group_by(Pagamento.fk_paciente_id)
        .subquery()
    )

    # Meses de vínculo
    meses_vinculo_expr = func.greatest(
        func.extract("year", func.age(func.current_date(), Paciente.created_at)) * 12
        + func.extract("month", func.age(func.current_date(), Paciente.created_at)),
        literal(0),
    )

    # Nome abreviado: primeiro nome + inicial do segundo
    nome_primeiro = func.split_part(Paciente.nome, " ", 1)
    nome_segundo = func.split_part(Paciente.nome, " ", 2)
    nome_abreviado = case(
        (nome_segundo == "", nome_primeiro),
        else_=nome_primeiro + " " + func.left(nome_segundo, 1) + ".",
    )

    is_captacao_pub = Paciente.fk_captacao.in_(CAPTACOES_IGNORAR_PAGAMENTO)

    query = (
        select(
            nome_abreviado.label("nome_abreviado"),
            meses_vinculo_expr.label("meses_vinculo"),
            func.coalesce(cons_pac_sub.c.realizadas, 0).label("consultas_realizadas"),
            func.coalesce(cons_pac_sub.c.registradas, 0).label("consultas_registradas"),
            cons_pac_sub.c.ultima_sessao,
            func.coalesce(pag_meses_sub.c.meses_pag, 0).label("meses_pag"),
            delta_pac.c.delta,
            is_captacao_pub.label("is_captacao_publica"),
            Paciente.created_at,
        )
        .outerjoin(cons_pac_sub, Paciente.pk_paciente == cons_pac_sub.c.fk_paciente)
        .outerjoin(pag_meses_sub, Paciente.pk_paciente == pag_meses_sub.c.fk_paciente_id)
        .outerjoin(
            delta_pac,
            (Paciente.pk_paciente == delta_pac.c.fk_paciente)
            & (Paciente.fk_terapeuta == delta_pac.c.fk_terapeuta),
        )
        .where(
            Paciente.fk_terapeuta == terapeuta_id,
            paciente_ativo_filter(),
        )
        .order_by(Paciente.nome)
    )

    result = await db.execute(query)
    rows = result.all()

    pacientes = []
    for r in rows:
        meses_v = int(r.meses_vinculo) if r.meses_vinculo is not None else 0
        realizadas = r.consultas_realizadas or 0
        registradas = r.consultas_registradas or 0
        taxa = round(realizadas / registradas * 100, 1) if registradas > 0 else None
        is_pub = bool(r.is_captacao_publica)
        meses_pag = r.meses_pag or 0
        meses_inadimpl = None if is_pub else max(meses_v - meses_pag, 0)
        d_ors = round(float(r.delta), 2) if r.delta is not None else None
        is_alerta = (meses_inadimpl is not None and meses_inadimpl >= 3) or (d_ors is not None and d_ors < 0)
        ultima = r.ultima_sessao.strftime("%Y-%m-%d") if r.ultima_sessao else None

        pacientes.append({
            "nome_abreviado": r.nome_abreviado or "—",
            "meses_vinculo": meses_v,
            "consultas_realizadas": realizadas,
            "consultas_registradas": registradas,
            "taxa_comparecimento": taxa,
            "meses_com_pagamento": None if is_pub else meses_pag,
            "meses_inadimplente": meses_inadimpl,
            "delta_ors": d_ors,
            "ultima_sessao": ultima,
            "is_alerta": is_alerta,
            "is_captacao_publica": is_pub,
        })

    # Timeline: consultas realizadas por mês (últimos 6 meses)
    INTERVAL_6M = text("interval '6 months'")
    mes_col = func.to_char(func.date_trunc(text("'month'"), Consulta.dat_consulta), text("'YYYY-MM'"))
    timeline_rows = (await db.execute(
        select(
            mes_col.label("mes"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
        )
        .where(
            Consulta.fk_terapeuta == terapeuta_id,
            Consulta.dat_consulta >= func.current_date() - INTERVAL_6M,
        )
        .group_by(mes_col)
        .order_by(mes_col)
    )).all()

    # Pagamentos por mês (últimos 6 meses)
    pag_col = func.to_char(func.date_trunc(text("'month'"), Pagamento.dat_pagamento), text("'YYYY-MM'"))
    pag_rows = {r.mes: int(r.pagaram) for r in (await db.execute(
        select(
            pag_col.label("mes"),
            func.count(func.distinct(Pagamento.fk_paciente_id)).label("pagaram"),
        )
        .where(
            Pagamento.fk_terapeuta_id == terapeuta_id,
            Pagamento.dat_pagamento >= func.current_date() - INTERVAL_6M,
        )
        .group_by(pag_col)
    )).all()}

    timeline = [
        {
            "mes": r.mes,
            "consultas_realizadas": r.realizadas or 0,
            "pacientes_pagaram": pag_rows.get(r.mes, 0),
        }
        for r in timeline_rows
    ]

    return {
        "terapeuta": {"id": ter_row.pk_terapeuta, "nome": ter_row.nome},
        "resumo": {
            "pacientes_ativos": pac_ativos,
            "consultas_por_paciente_mes": cons_por_pac,
            "pct_pagamento": pct_pagamento,
            "delta_ors_medio": round(float(delta_ors), 2) if delta_ors is not None else None,
            "fluxo_mes": {
                "entradas": entradas,
                "altas": altas,
                "desistencias": desistencias,
                "saldo": entradas - altas - desistencias,
            },
            "pacientes_consolidados": pacientes_consolidados,
            "pct_consolidados": pct_consolidados,
        },
        "pacientes": pacientes,
        "timeline": timeline,
    }
