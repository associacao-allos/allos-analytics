"""Helpers compartilhados entre services."""
from sqlalchemy import select, func, text, literal_column, extract, and_
from models import Avaliacao, Paciente, Consulta, Pagamento, AltaDesistencia, Terapeuta

# pk_terapeuta do registro "Sem Terapeuta" — pacientes vinculados a ele são inativos
SEM_TERAPEUTA_ID = 73

# Origem que indica reencaminhamento (excluir do tempo até 1ª sessão)
ORIGEM_REENCAMINHAMENTO = "REENCAMINHADO"

# Captações da Prefeitura — excluir de cálculos financeiros (pagamento, consolidados)
CAPTACOES_IGNORAR_PAGAMENTO = [13, 46]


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


async def compute_pct_pagamento_3meses(db, *, terapeuta_id: int | None = None):
    """Compute payment % for 3 months, returning dict matching PctPagamento schema."""

    # Denominator: active patients excluding Prefeitura
    denom_q = (
        select(func.count())
        .select_from(Paciente)
        .where(paciente_ativo_filter(), paciente_pagamento_filter())
    )
    if terapeuta_id is not None:
        denom_q = denom_q.where(Paciente.fk_terapeuta == terapeuta_id)
    total = await db.scalar(denom_q) or 0

    results = {}
    for months_ago, key in [(0, "mes_atual"), (1, "mes_anterior"), (2, "dois_meses_atras")]:
        q = pagamento_mes_subquery(terapeuta_id=terapeuta_id, months_ago=months_ago)
        q = q.join(Paciente, Paciente.pk_paciente == Pagamento.fk_paciente_id).where(
            paciente_pagamento_filter()
        )
        pagaram = await db.scalar(q) or 0
        results[key] = round(pagaram / max(total, 1) * 100, 1)
        if months_ago == 0:
            results["pagaram"] = pagaram

    return {
        "mes_atual": results["mes_atual"],
        "mes_anterior": results["mes_anterior"],
        "dois_meses_atras": results["dois_meses_atras"],
        "pacientes_pagaram_mes_atual": results["pagaram"],
        "pacientes_nao_pagaram_mes_atual": max(total - results["pagaram"], 0),
    }


def delta_ors_subquery(*, by_terapeuta: bool = False):
    """
    Retorna subquery com delta ORS (última.geral - primeira.geral)
    por par (fk_paciente, fk_terapeuta).

    Se by_terapeuta=True, agrupa resultado por fk_terapeuta.
    Se by_terapeuta=False, retorna AVG global.

    Uso:
        sub = delta_ors_subquery(by_terapeuta=True)
        # sub.c.fk_terapeuta, sub.c.delta_ors_medio
    """
    # Rank primeira e última avaliação por paciente+terapeuta
    first_rn = func.row_number().over(
        partition_by=[Avaliacao.fk_paciente, Avaliacao.fk_terapeuta],
        order_by=Avaliacao.dat_avaliacao.asc(),
    ).label("rn_first")

    last_rn = func.row_number().over(
        partition_by=[Avaliacao.fk_paciente, Avaliacao.fk_terapeuta],
        order_by=Avaliacao.dat_avaliacao.desc(),
    ).label("rn_last")

    ranked = (
        select(
            Avaliacao.fk_paciente,
            Avaliacao.fk_terapeuta,
            Avaliacao.geral,
            first_rn,
            last_rn,
        )
        .where(Avaliacao.geral.isnot(None), Avaliacao.dat_avaliacao.isnot(None))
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
