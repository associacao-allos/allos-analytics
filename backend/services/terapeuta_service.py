from sqlalchemy import select, func, extract, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased
from models import Terapeuta, Associado, Nucleo, Abordagem, Paciente, Consulta, Pagamento
from services._helpers import delta_ors_subquery, paciente_ativo_filter, SEM_TERAPEUTA_ID


async def get_terapeutas(
    db: AsyncSession,
    nucleo: int | None = None,
    abordagem: int | None = None,
    decano: int | None = None,
    ativo: bool | None = None,
) -> list[dict]:
    DecanoAssociado = aliased(Associado)

    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    # Subquery: pacientes ativos por terapeuta
    pac_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("pacientes_ativos"),
        )
        .where(paciente_ativo_filter())
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Subquery: consultas totais por terapeuta
    cons_sub = (
        select(
            Consulta.fk_terapeuta,
            func.count().label("consultas_total"),
            func.count().filter(Consulta.is_realizado == True).label("consultas_realizadas"),
        )
        .group_by(Consulta.fk_terapeuta)
        .subquery()
    )

    # Subqueries: consultas realizadas por mês (3 meses)
    def _cons_mes_sub(months_ago: int):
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

    cons_m0 = _cons_mes_sub(0)
    cons_m1 = _cons_mes_sub(1)
    cons_m2 = _cons_mes_sub(2)

    # Subquery: delta ORS médio por terapeuta
    delta_sub = delta_ors_subquery(by_terapeuta=True)

    # Subquery: pagamento mês atual por terapeuta
    pag_sub = (
        select(
            Pagamento.fk_terapeuta_id.label("fk_terapeuta"),
            func.count(func.distinct(Pagamento.fk_paciente_id)).label("pacientes_pagaram"),
        )
        .where(
            extract("month", Pagamento.dat_pagamento) == now_month,
            extract("year", Pagamento.dat_pagamento) == now_year,
        )
        .group_by(Pagamento.fk_terapeuta_id)
        .subquery()
    )

    # Subquery: pacientes consolidados por terapeuta
    # First: which patients are consolidated (paid in 2+ distinct months)
    pac_consolidado = (
        select(Pagamento.fk_paciente_id)
        .group_by(Pagamento.fk_paciente_id)
        .having(func.count(func.distinct(func.date_trunc("month", Pagamento.dat_pagamento))) >= 2)
        .subquery()
    )
    # Count consolidated patients per therapist via Paciente.fk_terapeuta
    consol_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("consolidados"),
        )
        .join(pac_consolidado, Paciente.pk_paciente == pac_consolidado.c.fk_paciente_id)
        .where(paciente_ativo_filter())
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    query = (
        select(
            Terapeuta.pk_terapeuta,
            Associado.nome.label("nome"),
            Nucleo.nucleo.label("nucleo"),
            Abordagem.abordagem.label("abordagem"),
            DecanoAssociado.nome.label("decano_nome"),
            func.coalesce(pac_sub.c.pacientes_ativos, 0).label("pacientes_ativos"),
            func.coalesce(cons_sub.c.consultas_total, 0).label("consultas_total"),
            func.coalesce(cons_sub.c.consultas_realizadas, 0).label("consultas_realizadas"),
            func.coalesce(cons_m0.c.realizadas, 0).label("realizadas_m0"),
            func.coalesce(cons_m1.c.realizadas, 0).label("realizadas_m1"),
            func.coalesce(cons_m2.c.realizadas, 0).label("realizadas_m2"),
            delta_sub.c.delta_ors_medio,
            func.coalesce(pag_sub.c.pacientes_pagaram, 0).label("pacientes_pagaram"),
            func.coalesce(consol_sub.c.consolidados, 0).label("consolidados"),
        )
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .outerjoin(Nucleo, Terapeuta.fk_nucleo == Nucleo.pk_nucleo)
        .outerjoin(Abordagem, Terapeuta.fk_abordagem == Abordagem.pk_abordagem)
        .outerjoin(DecanoAssociado, Terapeuta.fk_decano == DecanoAssociado.pk_associado)
        .outerjoin(pac_sub, Terapeuta.pk_terapeuta == pac_sub.c.fk_terapeuta)
        .outerjoin(cons_sub, Terapeuta.pk_terapeuta == cons_sub.c.fk_terapeuta)
        .outerjoin(cons_m0, Terapeuta.pk_terapeuta == cons_m0.c.fk_terapeuta)
        .outerjoin(cons_m1, Terapeuta.pk_terapeuta == cons_m1.c.fk_terapeuta)
        .outerjoin(cons_m2, Terapeuta.pk_terapeuta == cons_m2.c.fk_terapeuta)
        .outerjoin(delta_sub, Terapeuta.pk_terapeuta == delta_sub.c.fk_terapeuta)
        .outerjoin(pag_sub, Terapeuta.pk_terapeuta == pag_sub.c.fk_terapeuta)
        .outerjoin(consol_sub, Terapeuta.pk_terapeuta == consol_sub.c.fk_terapeuta)
    )

    if nucleo is not None:
        query = query.where(Terapeuta.fk_nucleo == nucleo)
    if abordagem is not None:
        query = query.where(Terapeuta.fk_abordagem == abordagem)
    if decano is not None:
        query = query.where(Terapeuta.fk_decano == decano)
    if ativo is not None:
        query = query.where(Terapeuta.is_active == ativo)

    query = query.order_by(Associado.nome)

    result = await db.execute(query)
    rows = result.all()

    terapeutas = []
    for r in rows:
        pac_ativos = r.pacientes_ativos or 0
        delta_ors = round(float(r.delta_ors_medio), 2) if r.delta_ors_medio is not None else None
        pagaram = r.pacientes_pagaram or 0
        nao_pagaram = max(pac_ativos - pagaram, 0)
        pct_pag = round(pagaram / max(pac_ativos, 1) * 100, 1)
        consolidados = r.consolidados or 0
        pct_consol = round(consolidados / max(pac_ativos, 1) * 100, 1)

        terapeutas.append({
            "id": r.pk_terapeuta,
            "nome": r.nome,
            "nucleo": r.nucleo,
            "abordagem": r.abordagem,
            "decano_nome": r.decano_nome,
            "pacientes_ativos": pac_ativos,
            "consultas_total": r.consultas_total or 0,
            "consultas_realizadas": r.consultas_realizadas or 0,
            "consultas_por_paciente": {
                "mes_atual": round((r.realizadas_m0 or 0) / max(pac_ativos, 1), 1),
                "mes_anterior": round((r.realizadas_m1 or 0) / max(pac_ativos, 1), 1),
                "dois_meses_atras": round((r.realizadas_m2 or 0) / max(pac_ativos, 1), 1),
            },
            "delta_ors_medio": delta_ors,
            "pct_pagamento_mes": pct_pag,
            "pacientes_pagaram": pagaram,
            "pacientes_nao_pagaram": nao_pagaram,
            "pacientes_consolidados": consolidados,
            "pct_consolidados": pct_consol,
        })

    return terapeutas
