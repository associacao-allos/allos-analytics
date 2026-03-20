from sqlalchemy import select, func, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased
from models import Terapeuta, Associado, Nucleo, Abordagem, Paciente, Consulta, Avaliacao


async def get_terapeutas(
    db: AsyncSession,
    nucleo: int | None = None,
    abordagem: int | None = None,
    decano: int | None = None,
    ativo: bool | None = None,
) -> list[dict]:
    DecanoAssociado = aliased(Associado)

    # Subquery: pacientes ativos por terapeuta
    pac_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("pacientes_ativos"),
        )
        .where(Paciente.is_active == True)
        .group_by(Paciente.fk_terapeuta)
        .subquery()
    )

    # Subquery: consultas por terapeuta
    cons_sub = (
        select(
            Consulta.fk_terapeuta,
            func.count().label("consultas_total"),
            func.count().filter(Consulta.is_realizado == True).label("consultas_realizadas"),
        )
        .group_by(Consulta.fk_terapeuta)
        .subquery()
    )

    # Subquery: ORS médio por terapeuta
    ors_sub = (
        select(
            Avaliacao.fk_terapeuta,
            func.avg(Avaliacao.geral).label("ors_medio"),
        )
        .group_by(Avaliacao.fk_terapeuta)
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
            ors_sub.c.ors_medio,
        )
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .outerjoin(Nucleo, Terapeuta.fk_nucleo == Nucleo.pk_nucleo)
        .outerjoin(Abordagem, Terapeuta.fk_abordagem == Abordagem.pk_abordagem)
        .outerjoin(DecanoAssociado, Terapeuta.fk_decano == DecanoAssociado.pk_associado)
        .outerjoin(pac_sub, Terapeuta.pk_terapeuta == pac_sub.c.fk_terapeuta)
        .outerjoin(cons_sub, Terapeuta.pk_terapeuta == cons_sub.c.fk_terapeuta)
        .outerjoin(ors_sub, Terapeuta.pk_terapeuta == ors_sub.c.fk_terapeuta)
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
        total = r.consultas_total or 0
        realizadas = r.consultas_realizadas or 0
        taxa = round(realizadas / max(total, 1) * 100, 1)
        ors = round(float(r.ors_medio), 2) if r.ors_medio is not None else None

        terapeutas.append({
            "id": r.pk_terapeuta,
            "nome": r.nome,
            "nucleo": r.nucleo,
            "abordagem": r.abordagem,
            "decano_nome": r.decano_nome,
            "pacientes_ativos": r.pacientes_ativos,
            "consultas_total": total,
            "consultas_realizadas": realizadas,
            "taxa_realizacao": taxa,
            "ors_medio": ors,
        })

    return terapeutas
