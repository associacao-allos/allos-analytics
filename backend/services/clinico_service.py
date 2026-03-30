from sqlalchemy import select, func, extract, case, text, literal, union_all
from sqlalchemy.ext.asyncio import AsyncSession
from models import Avaliacao, Paciente, AltaDesistencia, Terapeuta, Nucleo
from services._helpers import paciente_ativo_filter, SEM_TERAPEUTA_ID, terapeuta_ids_subquery, scope_filter
from services._cache import cached


@cached("clinico")
async def get_ors(
    db: AsyncSession,
    terapeuta_id: int | None = None,
    nucleo: int | None = None,
    periodo: str | None = None,
    associado_id: int | None = None,
) -> dict:
    ter_ids = terapeuta_ids_subquery(associado_id)
    base_filter = []
    if ter_ids is not None:
        base_filter.append(scope_filter(Avaliacao.fk_terapeuta, ter_ids))
    if terapeuta_id is not None:
        base_filter.append(Avaliacao.fk_terapeuta == terapeuta_id)
    if nucleo is not None:
        base_filter.append(
            Avaliacao.fk_terapeuta.in_(
                select(Terapeuta.pk_terapeuta).where(Terapeuta.fk_nucleo == nucleo)
            )
        )

    # Distribuição por dimensão (1 query com UNION ALL)
    dimensoes = {
        "individual": Avaliacao.individual,
        "interpessoal": Avaliacao.interpessoal,
        "social": Avaliacao.social,
        "geral": Avaliacao.geral,
    }
    parts = []
    for dim_name, dim_col in dimensoes.items():
        parts.append(
            select(
                literal(dim_name).label("dimensao"),
                dim_col.label("score"),
                func.count().label("count"),
            )
            .where(dim_col.isnot(None), *base_filter)
            .group_by(dim_col)
        )
    all_rows = (await db.execute(union_all(*parts))).all()

    # Group results by dimension
    dist_map: dict[str, list] = {d: [] for d in dimensoes}
    for r in all_rows:
        dist_map[r.dimensao].append({"score": r.score, "count": r.count})
    # Sort each dimension by score
    distribuicao = [
        {"dimensao": d, "distribuicao": sorted(dist_map[d], key=lambda x: x["score"])}
        for d in dimensoes
    ]

    # Evolução temporal (por mês)
    mes_col = func.to_char(func.date_trunc(text("'month'"), Avaliacao.dat_avaliacao), text("'YYYY-MM'"))
    evolucao_rows = (await db.execute(
        select(
            mes_col.label("periodo"),
            func.avg(Avaliacao.individual).label("individual"),
            func.avg(Avaliacao.interpessoal).label("interpessoal"),
            func.avg(Avaliacao.social).label("social"),
            func.avg(Avaliacao.geral).label("geral"),
        )
        .where(Avaliacao.dat_avaliacao.isnot(None), *base_filter)
        .group_by(mes_col)
        .order_by(mes_col)
    )).all()
    evolucao = [
        {
            "periodo": r.periodo,
            "individual": round(float(r.individual), 2) if r.individual else None,
            "interpessoal": round(float(r.interpessoal), 2) if r.interpessoal else None,
            "social": round(float(r.social), 2) if r.social else None,
            "geral": round(float(r.geral), 2) if r.geral else None,
        }
        for r in evolucao_rows
    ]

    # Satisfação
    sat_row = (await db.execute(
        select(
            (func.avg(case((Avaliacao.continuar_terapeuta == True, 1), else_=0)) * 100).label("cont_ter"),
            (func.avg(case((Avaliacao.continuar_allos == True, 1), else_=0)) * 100).label("cont_allos"),
            func.avg(Avaliacao.qualidade_geral).label("qualidade"),
        )
        .where(*base_filter)
    )).one()

    return {
        "distribuicao": distribuicao,
        "evolucao": evolucao,
        "satisfacao": {
            "continuar_terapeuta_pct": round(float(sat_row.cont_ter), 1) if sat_row.cont_ter else None,
            "continuar_allos_pct": round(float(sat_row.cont_allos), 1) if sat_row.cont_allos else None,
            "qualidade_media": round(float(sat_row.qualidade), 2) if sat_row.qualidade else None,
        },
    }


@cached("clinico")
async def get_retencao(db: AsyncSession, associado_id: int | None = None) -> dict:
    ter_ids = terapeuta_ids_subquery(associado_id)

    total = await db.scalar(
        select(func.count()).select_from(Paciente).where(scope_filter(Paciente.fk_terapeuta, ter_ids))
    ) or 0
    # Paciente ativo = fk_terapeuta != "Sem Terapeuta"
    ativos = await db.scalar(
        select(func.count())
        .select_from(Paciente)
        .where(paciente_ativo_filter(), scope_filter(Paciente.fk_terapeuta, ter_ids))
    ) or 0

    alta_row = (await db.execute(
        select(
            func.count().filter(AltaDesistencia.alta_desistencia == "alta").label("altas"),
            func.count().filter(AltaDesistencia.alta_desistencia == "desistencia").label("desistencias"),
        ).where(scope_filter(AltaDesistencia.fk_terapeuta, ter_ids))
    )).one()

    # Motivos
    motivo_rows = (await db.execute(
        select(
            AltaDesistencia.motivo_cancel.label("motivo"),
            func.count().label("count"),
        )
        .where(scope_filter(AltaDesistencia.fk_terapeuta, ter_ids))
        .group_by(AltaDesistencia.motivo_cancel)
        .order_by(func.count().desc())
    )).all()
    total_motivos = sum(r.count for r in motivo_rows)
    motivos = [
        {
            "motivo": r.motivo,
            "count": r.count,
            "pct": round(r.count / max(total_motivos, 1) * 100, 1),
        }
        for r in motivo_rows
    ]

    # Tempo médio de tratamento
    tempo_medio = await db.scalar(
        select(func.avg(
            func.extract("epoch", AltaDesistencia.dat_sessao - Paciente.created_at) / 86400
        ))
        .select_from(AltaDesistencia)
        .join(Paciente, AltaDesistencia.fk_paciente == Paciente.pk_paciente)
        .where(
            AltaDesistencia.dat_sessao.isnot(None), Paciente.created_at.isnot(None),
            scope_filter(AltaDesistencia.fk_terapeuta, ter_ids),
        )
    )

    # Taxa de retenção por núcleo
    grupo_q = (
        select(
            Nucleo.nucleo.label("grupo"),
            func.count(Paciente.pk_paciente).label("total_pac"),
            func.count().filter(Paciente.fk_terapeuta != SEM_TERAPEUTA_ID).label("ativos_pac"),
        )
        .select_from(Paciente)
        .join(Terapeuta, Paciente.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(Nucleo, Terapeuta.fk_nucleo == Nucleo.pk_nucleo)
        .where(scope_filter(Terapeuta.pk_terapeuta, ter_ids))
        .group_by(Nucleo.nucleo)
    )
    grupo_rows = (await db.execute(grupo_q)).all()
    por_grupo = [
        {
            "grupo": r.grupo,
            "taxa_retencao": round(r.ativos_pac / max(r.total_pac, 1) * 100, 1),
        }
        for r in grupo_rows
    ]

    return {
        "total_pacientes": total,
        "ativos": ativos,
        "em_alta": alta_row.altas,
        "desistencias": alta_row.desistencias,
        "motivos": motivos,
        "tempo_medio_tratamento_dias": round(float(tempo_medio), 1) if tempo_medio else None,
        "por_grupo": por_grupo,
    }
