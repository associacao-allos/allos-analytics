"""Helpers compartilhados entre services."""
from sqlalchemy import select, func, text, literal_column, extract, and_, literal
from models import Avaliacao, Paciente, Consulta, Pagamento, AltaDesistencia, Terapeuta

# pk_terapeuta do registro "Sem Terapeuta" — pacientes vinculados a ele são inativos
SEM_TERAPEUTA_ID = 73

# Origem que indica reencaminhamento (excluir do tempo até 1ª sessão)
ORIGEM_REENCAMINHAMENTO = "REENCAMINHADO"

# Captações da Prefeitura — excluir de cálculos financeiros (pagamento, consolidados)
CAPTACOES_IGNORAR_PAGAMENTO = [13, 46]


def terapeuta_ids_subquery(associado_id: int | None):
    """Subquery com pk_terapeuta dos supervisionados de um decano.
    Retorna None se associado_id é None (admin vê tudo)."""
    if associado_id is None:
        return None
    return select(Terapeuta.pk_terapeuta).where(
        Terapeuta.fk_decano == associado_id,
        Terapeuta.is_active == True,
    )


def scope_filter(fk_col, ter_ids):
    """Aplica filtro .in_(ter_ids) se ter_ids não é None, senão retorna True (sem filtro)."""
    if ter_ids is None:
        return literal(True)
    return fk_col.in_(ter_ids)


def paciente_ativo_filter():
    """Paciente ativo = fk_terapeuta aponta para terapeuta ativo e != 'Sem Terapeuta' (pk=73)."""
    return and_(
        Paciente.fk_terapeuta != SEM_TERAPEUTA_ID,
        Paciente.fk_terapeuta.in_(
            select(Terapeuta.pk_terapeuta).where(Terapeuta.is_active == True)
        ),
    )


def paciente_pagamento_filter():
    """Filtro adicional para métricas financeiras: excluir captações da Prefeitura."""
    return Paciente.fk_captacao.notin_(CAPTACOES_IGNORAR_PAGAMENTO)


def _month_year_filter(date_col, months_ago: int = 0):
    """Filter for a specific month relative to current date.
    months_ago=0 → current month, 1 → previous month, etc."""
    target = func.current_date() - text(f"interval '{months_ago} months'")
    return and_(
        extract("month", date_col) == extract("month", target),
        extract("year", date_col) == extract("year", target),
    )


def consultas_por_paciente_mes_subquery(*, terapeuta_id: int | None = None, months_ago: int = 0):
    """Consultas realizadas / pacientes ativos para um mês específico.
    Returns a scalar select."""
    target = func.current_date() - text(f"interval '{months_ago} months'")

    cons_q = select(func.count()).where(
        Consulta.is_realizado == True,
        extract("month", Consulta.dat_consulta) == extract("month", target),
        extract("year", Consulta.dat_consulta) == extract("year", target),
    )
    if terapeuta_id is not None:
        cons_q = cons_q.where(Consulta.fk_terapeuta == terapeuta_id)

    return cons_q


def pagamento_mes_subquery(*, terapeuta_id: int | None = None, months_ago: int = 0):
    """Pacientes with payment in a specific month (0=current, 1=previous, etc.)."""
    target = func.current_date() - text(f"interval '{months_ago} months'")
    target_month = extract("month", target)
    target_year = extract("year", target)

    q = (
        select(func.count(func.distinct(Pagamento.fk_paciente_id)))
        .where(
            extract("month", Pagamento.dat_pagamento) == target_month,
            extract("year", Pagamento.dat_pagamento) == target_year,
        )
    )
    if terapeuta_id is not None:
        q = q.where(Pagamento.fk_terapeuta_id == terapeuta_id)
    return q


async def compute_pct_pagamento_3meses(db, *, terapeuta_id: int | None = None, associado_id: int | None = None):
    """Compute payment % for 3 months, returning dict matching PctPagamento schema.
    Uses 2 queries: 1 denominator + 1 conditional aggregation for all 3 months.
    associado_id filtra pelos terapeutas do decano."""

    ter_ids = terapeuta_ids_subquery(associado_id)

    # Denominator: active patients excluding Prefeitura
    denom_q = (
        select(func.count())
        .select_from(Paciente)
        .where(paciente_ativo_filter(), paciente_pagamento_filter(), scope_filter(Paciente.fk_terapeuta, ter_ids))
    )
    if terapeuta_id is not None:
        denom_q = denom_q.where(Paciente.fk_terapeuta == terapeuta_id)
    total = await db.scalar(denom_q) or 0

    # Single query: count distinct patients with payment in each of 3 months
    q = (
        select(
            func.count(func.distinct(Pagamento.fk_paciente_id))
                .filter(_month_year_filter(Pagamento.dat_pagamento, 0)).label("m0"),
            func.count(func.distinct(Pagamento.fk_paciente_id))
                .filter(_month_year_filter(Pagamento.dat_pagamento, 1)).label("m1"),
            func.count(func.distinct(Pagamento.fk_paciente_id))
                .filter(_month_year_filter(Pagamento.dat_pagamento, 2)).label("m2"),
        )
        .select_from(Pagamento)
        .join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id)
        .where(paciente_pagamento_filter(), scope_filter(Pagamento.fk_terapeuta_id, ter_ids))
    )
    if terapeuta_id is not None:
        q = q.where(Pagamento.fk_terapeuta_id == terapeuta_id)

    row = (await db.execute(q)).one()
    m0 = row.m0 or 0
    m1 = row.m1 or 0
    m2 = row.m2 or 0

    return {
        "mes_atual": round(m0 / max(total, 1) * 100, 1),
        "mes_anterior": round(m1 / max(total, 1) * 100, 1),
        "dois_meses_atras": round(m2 / max(total, 1) * 100, 1),
        "pacientes_pagaram_mes_atual": m0,
        "pacientes_nao_pagaram_mes_atual": max(total - m0, 0),
    }


def delta_ors_subquery(*, by_terapeuta: bool = False, associado_id: int | None = None):
    """
    Retorna subquery com delta ORS (última.geral - primeira.geral)
    por par (fk_paciente, fk_terapeuta).

    Se by_terapeuta=True, agrupa resultado por fk_terapeuta.
    Se by_terapeuta=False, retorna AVG global.
    associado_id filtra pelos terapeutas do decano.

    Uso:
        sub = delta_ors_subquery(by_terapeuta=True)
        # sub.c.fk_terapeuta, sub.c.delta_ors_medio
    """
    ter_ids = terapeuta_ids_subquery(associado_id)

    # Rank primeira e última avaliação por paciente+terapeuta
    first_rn = func.row_number().over(
        partition_by=[Avaliacao.fk_paciente, Avaliacao.fk_terapeuta],
        order_by=Avaliacao.dat_avaliacao.asc(),
    ).label("rn_first")

    last_rn = func.row_number().over(
        partition_by=[Avaliacao.fk_paciente, Avaliacao.fk_terapeuta],
        order_by=Avaliacao.dat_avaliacao.desc(),
    ).label("rn_last")

    base_where = [Avaliacao.geral.isnot(None), Avaliacao.dat_avaliacao.isnot(None)]
    if ter_ids is not None:
        base_where.append(scope_filter(Avaliacao.fk_terapeuta, ter_ids))

    ranked = (
        select(
            Avaliacao.fk_paciente,
            Avaliacao.fk_terapeuta,
            Avaliacao.geral,
            first_rn,
            last_rn,
        )
        .where(*base_where)
        .subquery("ranked")
    )

    # Self-join: primeira (rn_first=1) com última (rn_last=1)
    from sqlalchemy.orm import aliased
    first = ranked.alias("first_eval")
    last = ranked.alias("last_eval")

    deltas = (
        select(
            first.c.fk_paciente,
            first.c.fk_terapeuta,
            (last.c.geral - first.c.geral).label("delta"),
        )
        .select_from(first)
        .join(
            last,
            (first.c.fk_paciente == last.c.fk_paciente)
            & (first.c.fk_terapeuta == last.c.fk_terapeuta),
        )
        .where(
            first.c.rn_first == 1,
            last.c.rn_last == 1,
            # Excluir pacientes com apenas 1 avaliação (first == last)
            first.c.rn_last != 1,
        )
        .subquery("deltas")
    )

    if by_terapeuta:
        return (
            select(
                deltas.c.fk_terapeuta,
                func.avg(deltas.c.delta).label("delta_ors_medio"),
            )
            .group_by(deltas.c.fk_terapeuta)
            .subquery("delta_ors_by_ter")
        )
    else:
        return deltas
