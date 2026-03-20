from sqlalchemy import select, func, extract, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased
from models import Terapeuta, Associado, Nucleo, Abordagem, Paciente, Consulta, Avaliacao
from services._helpers import delta_ors_subquery


async def get_terapeutas(
    db: AsyncSession,
    nucleo: int | None = None,
    abordagem: int | None = None,
    decano: int | None = None,
    ativo: bool | None = None,
) -> list[dict]:
    DecanoAssociado = aliased(Associado)

    # Subquery: pacientes ativos por terapeuta (paciente cujo terapeuta é ativo)
    pac_sub = (
        select(
            Paciente.fk_terapeuta,
            func.count().label("pacientes_ativos"),
        )
        .join(Terapeuta, Paciente.fk_terapeuta == Terapeuta.pk_terapeuta)
        .where(Terapeuta.is_active == True)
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

    # Subquery: consultas realizadas no mês atual por terapeuta
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())
    cons_mes_sub = (
        select(
            Consulta.fk_terapeuta,
            func.count().filter(Consulta.is_realizado == True).label("realizadas_mes"),
        )
        .where(
            extract("month", Consulta.dat_consulta) == now_month,
            extract("year", Consulta.dat_consulta) == now_year,
        )
        .group_by(Consulta.fk_terapeuta)
        .subquery()
    )

    # Subquery: delta ORS médio por terapeuta
    delta_sub = delta_ors_subquery(by_terapeuta=True)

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
            func.coalesce(cons_mes_sub.c.realizadas_mes, 0).label("realizadas_mes"),
            delta_sub.c.delta_ors_medio,
        )
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .outerjoin(Nucleo, Terapeuta.fk_nucleo == Nucleo.pk_nucleo)
        .outerjoin(Abordagem, Terapeuta.fk_abordagem == Abordagem.pk_abordagem)
        .outerjoin(DecanoAssociado, Terapeuta.fk_decano == DecanoAssociado.pk_associado)
        .outerjoin(pac_sub, Terapeuta.pk_terapeuta == pac_sub.c.fk_terapeuta)
        .outerjoin(cons_sub, Terapeuta.pk_terapeuta == cons_sub.c.fk_terapeuta)
        .outerjoin(cons_mes_sub, Terapeuta.pk_terapeuta == cons_mes_sub.c.fk_terapeuta)
        .outerjoin(delta_sub, Terapeuta.pk_terapeuta == delta_sub.c.fk_terapeuta)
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
        pac_ativos = r.pacientes_ativos or 0
        realizadas_mes = r.realizadas_mes or 0
        delta_ors = round(float(r.delta_ors_medio), 2) if r.delta_ors_medio is not None else None
        cons_pac_mes = round(realizadas_mes / max(pac_ativos, 1), 1)

        terapeutas.append({
            "id": r.pk_terapeuta,
            "nome": r.nome,
            "nucleo": r.nucleo,
            "abordagem": r.abordagem,
            "decano_nome": r.decano_nome,
            "pacientes_ativos": pac_ativos,
            "consultas_total": total,
            "consultas_realizadas": realizadas,
            "consultas_por_paciente_mes": cons_pac_mes,
            "delta_ors_medio": delta_ors,
        })

    return terapeutas
