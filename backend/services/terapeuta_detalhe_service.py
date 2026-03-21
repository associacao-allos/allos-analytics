from sqlalchemy import select, func, extract, case, text, literal_column, Date, cast
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased
from models import (
    Terapeuta, Associado, Nucleo, Abordagem, Modalidade,
    Paciente, Consulta, Avaliacao, Pagamento, AltaDesistencia,
)
from services._helpers import (
    delta_ors_subquery, SEM_TERAPEUTA_ID, ORIGEM_REENCAMINHAMENTO,
)

INTERVAL_12M = text("interval '12 months'")


def _mes_col(date_col):
    """Helper: to_char(date_trunc('month', col), 'YYYY-MM')"""
    return func.to_char(func.date_trunc(text("'month'"), date_col), text("'YYYY-MM'"))


async def get_terapeuta_detalhe(db: AsyncSession, terapeuta_id: int) -> dict | None:
    DecanoAssoc = aliased(Associado)

    # Basic info
    row = (await db.execute(
        select(
            Terapeuta.pk_terapeuta,
            Terapeuta.pacientes_max,
            Terapeuta.is_active,
            Terapeuta.fk_associado,
            Associado.nome,
            Nucleo.nucleo,
            Abordagem.abordagem,
            DecanoAssoc.nome.label("decano_nome"),
            Modalidade.modalidade,
        )
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .outerjoin(Nucleo, Terapeuta.fk_nucleo == Nucleo.pk_nucleo)
        .outerjoin(Abordagem, Terapeuta.fk_abordagem == Abordagem.pk_abordagem)
        .outerjoin(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .outerjoin(Modalidade, Terapeuta.fk_modalidade == Modalidade.pk_modalidade)
        .where(Terapeuta.pk_terapeuta == terapeuta_id)
    )).first()

    if row is None:
        return None

    # Pacientes ativos
    if terapeuta_id == SEM_TERAPEUTA_ID:
        pac_ativos = 0
    else:
        pac_ativos = await db.scalar(
            select(func.count()).select_from(Paciente)
            .where(Paciente.fk_terapeuta == terapeuta_id)
        ) or 0

    # Consultas totais e realizadas
    cons_row = (await db.execute(
        select(
            func.count().label("total"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
        ).where(Consulta.fk_terapeuta == terapeuta_id)
    )).one()
    cons_total = cons_row.total or 0
    cons_realizadas = cons_row.realizadas or 0
    taxa = round(cons_realizadas / max(cons_total, 1) * 100, 1)

    # ── MÉTRICA 1: Cons./pac./mês últimos 3 meses ──
    cons_por_pac = {}
    for months_ago, key in [(0, "mes_atual"), (1, "mes_anterior"), (2, "dois_meses_atras")]:
        target = func.current_date() - text(f"interval '{months_ago} months'")
        realizadas = await db.scalar(
            select(func.count()).where(
                Consulta.fk_terapeuta == terapeuta_id,
                Consulta.is_realizado == True,
                extract("month", Consulta.dat_consulta) == extract("month", target),
                extract("year", Consulta.dat_consulta) == extract("year", target),
            )
        ) or 0
        cons_por_pac[key] = round(realizadas / max(pac_ativos, 1), 1)

    # Delta ORS médio
    delta_sub = delta_ors_subquery(by_terapeuta=True)
    delta_ors = await db.scalar(
        select(delta_sub.c.delta_ors_medio)
        .where(delta_sub.c.fk_terapeuta == terapeuta_id)
    )

    # ORS médio absoluto
    ors_medio = await db.scalar(
        select(func.avg(Avaliacao.geral))
        .where(Avaliacao.fk_terapeuta == terapeuta_id)
    )

    # ORS por dimensão
    ors_dim_row = (await db.execute(
        select(
            func.avg(Avaliacao.individual).label("individual"),
            func.avg(Avaliacao.interpessoal).label("interpessoal"),
            func.avg(Avaliacao.social).label("social"),
            func.avg(Avaliacao.geral).label("geral"),
        ).where(Avaliacao.fk_terapeuta == terapeuta_id)
    )).one()

    # Receita total
    receita_total = await db.scalar(
        select(func.sum(Pagamento.vlr_pago))
        .where(Pagamento.fk_terapeuta_id == terapeuta_id)
    )

    # ── MÉTRICA 2: % Pagamento no mês ──
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())
    pacientes_pagaram = await db.scalar(
        select(func.count(func.distinct(Pagamento.fk_paciente_id))).where(
            Pagamento.fk_terapeuta_id == terapeuta_id,
            extract("month", Pagamento.dat_pagamento) == now_month,
            extract("year", Pagamento.dat_pagamento) == now_year,
        )
    ) or 0
    pacientes_nao_pagaram = max(pac_ativos - pacientes_pagaram, 0)
    pct_pagamento = round(pacientes_pagaram / max(pac_ativos, 1) * 100, 1)

    # ── MÉTRICA 3: Fluxo de pacientes ──
    fluxo = {}
    for months_ago, key in [(0, "mes_atual"), (1, "mes_anterior"), (2, "dois_meses_atras")]:
        target = func.current_date() - text(f"interval '{months_ago} months'")
        t_month = extract("month", target)
        t_year = extract("year", target)

        entradas = await db.scalar(
            select(func.count()).select_from(Paciente).where(
                extract("month", Paciente.created_at) == t_month,
                extract("year", Paciente.created_at) == t_year,
                Paciente.fk_terapeuta == terapeuta_id,
            )
        ) or 0

        alta_row = (await db.execute(
            select(
                func.count().filter(AltaDesistencia.alta_desistencia == "alta").label("altas"),
                func.count().filter(AltaDesistencia.alta_desistencia == "desistencia").label("desistencias"),
            ).where(
                AltaDesistencia.fk_terapeuta == terapeuta_id,
                extract("month", AltaDesistencia.dat_sessao) == t_month,
                extract("year", AltaDesistencia.dat_sessao) == t_year,
            )
        )).one()

        altas = alta_row.altas or 0
        desistencias = alta_row.desistencias or 0
        fluxo[key] = {
            "entradas": entradas,
            "altas": altas,
            "desistencias": desistencias,
            "saldo": entradas - altas - desistencias,
        }

    # ── MÉTRICA 4: Tempo até 1ª sessão ──
    first_consulta = (
        select(
            Consulta.fk_paciente,
            func.min(Consulta.dat_consulta).label("primeira_consulta"),
        )
        .where(
            Consulta.is_realizado == True,
            Consulta.fk_terapeuta == terapeuta_id,
        )
        .group_by(Consulta.fk_paciente)
        .subquery()
    )

    # date - date returns integer (days) in PostgreSQL
    tempo_avg = await db.scalar(
        select(
            func.avg(first_consulta.c.primeira_consulta - cast(Paciente.created_at, Date))
        )
        .select_from(Paciente)
        .join(first_consulta, Paciente.pk_paciente == first_consulta.c.fk_paciente)
        .where(
            Paciente.created_at >= func.current_date() - text("interval '3 months'"),
            Paciente.origem_paciente != ORIGEM_REENCAMINHAMENTO,
        )
    )

    # ── MÉTRICA 5: Pacientes consolidados ──
    # Patients currently assigned to this therapist who paid in 2+ distinct months
    consolidados_sub = (
        select(Pagamento.fk_paciente_id)
        .join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id)
        .where(Paciente.fk_terapeuta == terapeuta_id)
        .group_by(Pagamento.fk_paciente_id)
        .having(func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))) >= 2)
        .subquery()
    )
    pacientes_consolidados = await db.scalar(
        select(func.count()).select_from(consolidados_sub)
    ) or 0
    pct_consolidados = round(pacientes_consolidados / max(pac_ativos, 1) * 100, 1)

    # Timeline consultas (últimos 12 meses)
    mes_cons = _mes_col(Consulta.dat_consulta)
    timeline_cons = (await db.execute(
        select(
            mes_cons.label("mes"),
            func.count().label("consultas"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas"),
        )
        .where(
            Consulta.fk_terapeuta == terapeuta_id,
            Consulta.dat_consulta >= func.current_date() - INTERVAL_12M,
        )
        .group_by(mes_cons)
        .order_by(mes_cons)
    )).all()

    # Timeline ORS por mês
    mes_aval = _mes_col(Avaliacao.dat_avaliacao)
    timeline_ors = {r.mes: r.ors_medio for r in (await db.execute(
        select(
            mes_aval.label("mes"),
            func.avg(Avaliacao.geral).label("ors_medio"),
        )
        .where(
            Avaliacao.fk_terapeuta == terapeuta_id,
            Avaliacao.dat_avaliacao >= func.current_date() - INTERVAL_12M,
        )
        .group_by(mes_aval)
    )).all()}

    # Timeline receita por mês
    mes_pag = _mes_col(Pagamento.dat_pagamento)
    timeline_receita = {r.mes: float(r.receita or 0) for r in (await db.execute(
        select(
            mes_pag.label("mes"),
            func.sum(Pagamento.vlr_pago).label("receita"),
        )
        .where(
            Pagamento.fk_terapeuta_id == terapeuta_id,
            Pagamento.dat_pagamento >= func.current_date() - INTERVAL_12M,
        )
        .group_by(mes_pag)
    )).all()}

    timeline = []
    for t in timeline_cons:
        timeline.append({
            "mes": t.mes,
            "consultas": t.consultas,
            "realizadas": t.realizadas,
            "ors_medio": round(float(timeline_ors[t.mes]), 2) if t.mes in timeline_ors and timeline_ors[t.mes] is not None else None,
            "receita": timeline_receita.get(t.mes, 0.0),
        })

    # Desfechos
    alta_row = (await db.execute(
        select(
            func.count().filter(AltaDesistencia.alta_desistencia == "alta").label("altas"),
            func.count().filter(AltaDesistencia.alta_desistencia == "desistencia").label("desistencias"),
        ).where(AltaDesistencia.fk_terapeuta == terapeuta_id)
    )).one()

    motivos = (await db.execute(
        select(
            AltaDesistencia.motivo_cancel.label("motivo"),
            func.count().label("count"),
        )
        .where(AltaDesistencia.fk_terapeuta == terapeuta_id)
        .group_by(AltaDesistencia.motivo_cancel)
        .order_by(func.count().desc())
    )).all()

    pac_max = row.pacientes_max
    capacidade = round(pac_ativos / pac_max * 100, 1) if pac_max and pac_max > 0 else None

    return {
        "id": row.pk_terapeuta,
        "nome": row.nome,
        "nucleo": row.nucleo,
        "abordagem": row.abordagem,
        "decano_nome": row.decano_nome,
        "modalidade": row.modalidade,
        "pacientes_ativos": pac_ativos,
        "pacientes_max": pac_max,
        "capacidade_pct": capacidade,
        "consultas_total": cons_total,
        "consultas_realizadas": cons_realizadas,
        "taxa_realizacao": taxa,
        "consultas_por_paciente": cons_por_pac,
        "delta_ors_medio": round(float(delta_ors), 2) if delta_ors is not None else None,
        "ors_medio": round(float(ors_medio), 2) if ors_medio is not None else None,
        "receita_total": float(receita_total or 0),
        "pct_pagamento_mes": pct_pagamento,
        "pacientes_pagaram": pacientes_pagaram,
        "pacientes_nao_pagaram": pacientes_nao_pagaram,
        "fluxo_pacientes": fluxo,
        "tempo_primeira_sessao_dias": round(float(tempo_avg), 1) if tempo_avg is not None else None,
        "pacientes_consolidados": pacientes_consolidados,
        "pct_consolidados": pct_consolidados,
        "timeline": timeline,
        "desfechos": {
            "altas": alta_row.altas,
            "desistencias": alta_row.desistencias,
            "motivos": [{"motivo": m.motivo, "count": m.count} for m in motivos],
        },
        "ors_dimensoes": {
            "individual": round(float(ors_dim_row.individual), 2) if ors_dim_row.individual is not None else None,
            "interpessoal": round(float(ors_dim_row.interpessoal), 2) if ors_dim_row.interpessoal is not None else None,
            "social": round(float(ors_dim_row.social), 2) if ors_dim_row.social is not None else None,
            "geral": round(float(ors_dim_row.geral), 2) if ors_dim_row.geral is not None else None,
        },
    }
