"""Helpers compartilhados entre services."""
from sqlalchemy import select, func, text, literal_column, extract, and_
from models import Avaliacao, Paciente, Consulta, Pagamento, AltaDesistencia

# pk_terapeuta do registro "Sem Terapeuta" — pacientes vinculados a ele são inativos
SEM_TERAPEUTA_ID = 73

# Origem que indica reencaminhamento (excluir do tempo até 1ª sessão)
ORIGEM_REENCAMINHAMENTO = "REENCAMINHADO"


def paciente_ativo_filter():
    """Paciente ativo = fk_terapeuta != 'Sem Terapeuta' (pk=73)."""
    return Paciente.fk_terapeuta != SEM_TERAPEUTA_ID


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


def pagamento_mes_subquery(*, terapeuta_id: int | None = None):
    """Pacientes with payment in current month."""
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())

    q = (
        select(func.count(func.distinct(Pagamento.fk_paciente_id)))
        .where(
            extract("month", Pagamento.dat_pagamento) == now_month,
            extract("year", Pagamento.dat_pagamento) == now_year,
        )
    )
    if terapeuta_id is not None:
        q = q.where(Pagamento.fk_terapeuta_id == terapeuta_id)
    return q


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
