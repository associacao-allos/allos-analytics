"""Helpers compartilhados entre services."""
from sqlalchemy import select, func, text, literal_column
from models import Avaliacao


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
