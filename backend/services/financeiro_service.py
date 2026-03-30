from sqlalchemy import select, func, extract, text
from sqlalchemy.ext.asyncio import AsyncSession
from models import Pagamento, Terapeuta, Associado
from services._helpers import terapeuta_ids_subquery, scope_filter
from services._cache import cached


def _mes_col(date_col):
    return func.to_char(func.date_trunc(text("'month'"), date_col), text("'YYYY-MM'"))


@cached("financeiro")
async def get_financeiro(
    db: AsyncSession,
    terapeuta_id: int | None = None,
    periodo: str | None = None,
    associado_id: int | None = None,
) -> dict:
    ter_ids = terapeuta_ids_subquery(associado_id)
    base_filter = []
    if ter_ids is not None:
        base_filter.append(scope_filter(Pagamento.fk_terapeuta_id, ter_ids))
    if terapeuta_id is not None:
        base_filter.append(Pagamento.fk_terapeuta_id == terapeuta_id)

    # Receita total
    receita_total = await db.scalar(
        select(func.sum(Pagamento.vlr_pago)).where(*base_filter)
    )

    # Receita mês atual
    receita_mes = await db.scalar(
        select(func.sum(Pagamento.vlr_pago)).where(
            extract("month", Pagamento.dat_pagamento) == extract("month", func.current_date()),
            extract("year", Pagamento.dat_pagamento) == extract("year", func.current_date()),
            *base_filter,
        )
    )

    # Ticket médio
    ticket_medio = await db.scalar(
        select(func.avg(Pagamento.vlr_pago)).where(
            Pagamento.vlr_pago.isnot(None),
            Pagamento.vlr_pago > 0,
            *base_filter,
        )
    )

    # Trend mensal (últimos 12 meses)
    mes = _mes_col(Pagamento.dat_pagamento)
    trend_rows = (await db.execute(
        select(
            mes.label("mes"),
            func.sum(Pagamento.vlr_pago).label("receita"),
            func.count().label("n_pagamentos"),
        )
        .where(
            Pagamento.dat_pagamento >= func.current_date() - text("interval '12 months'"),
            *base_filter,
        )
        .group_by(mes)
        .order_by(mes)
    )).all()

    trend = [
        {
            "mes": r.mes,
            "receita": float(r.receita or 0),
            "n_pagamentos": r.n_pagamentos,
        }
        for r in trend_rows
    ]

    # NFS status
    nfs_rows = (await db.execute(
        select(
            Pagamento.status_nfs.label("status"),
            func.count().label("count"),
        )
        .where(*base_filter)
        .group_by(Pagamento.status_nfs)
        .order_by(func.count().desc())
    )).all()

    nfs_status = [{"status": r.status, "count": r.count} for r in nfs_rows]

    return {
        "receita_total": float(receita_total or 0),
        "receita_mes_atual": float(receita_mes or 0),
        "ticket_medio": round(float(ticket_medio), 2) if ticket_medio else None,
        "trend": trend,
        "nfs_status": nfs_status,
    }


@cached("financeiro")
async def get_top_terapeutas_receita(db: AsyncSession, limit: int = 10, associado_id: int | None = None) -> list[dict]:
    """Top terapeutas por receita total."""
    ter_ids = terapeuta_ids_subquery(associado_id)
    rows = (await db.execute(
        select(
            Associado.nome,
            func.sum(Pagamento.vlr_pago).label("receita"),
        )
        .join(Terapeuta, Pagamento.fk_terapeuta_id == Terapeuta.pk_terapeuta)
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .where(Pagamento.vlr_pago.isnot(None), scope_filter(Pagamento.fk_terapeuta_id, ter_ids))
        .group_by(Associado.nome)
        .order_by(func.sum(Pagamento.vlr_pago).desc())
        .limit(limit)
    )).all()

    return [
        {"nome": r.nome, "receita": float(r.receita or 0)}
        for r in rows
    ]
