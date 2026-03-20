from sqlalchemy import select, func, extract, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased
from models import (
    Terapeuta, Associado, Nucleo, Abordagem, Clinica, Modalidade,
    Paciente, Consulta, Avaliacao, Pagamento, Selecao,
)
from services._helpers import delta_ors_subquery

DIMENSOES = [
    "estagio_mudanca", "estrutura", "encerramento", "acolhimento",
    "seguranca_terapeuta", "seguranca_metodo", "aprofundar",
    "hipoteses", "interpretacao", "frase_timing", "corpo_setting",
    "insight_potencia",
]

GRUPO_MAP = {
    "nucleo": (Nucleo, Terapeuta.fk_nucleo, Nucleo.pk_nucleo, Nucleo.nucleo),
    "abordagem": (Abordagem, Terapeuta.fk_abordagem, Abordagem.pk_abordagem, Abordagem.abordagem),
    "clinica": (Clinica, Terapeuta.fk_clinica, Clinica.pk_clinica, Clinica.clinica),
    "modalidade": (Modalidade, Terapeuta.fk_modalidade, Modalidade.pk_modalidade, Modalidade.modalidade),
}


async def get_comparativo(db: AsyncSession, grupo_por: str) -> list[dict]:
    DecanoAssoc = aliased(Associado)

    if grupo_por == "decano":
        return await _comparativo_decano(db)

    if grupo_por not in GRUPO_MAP:
        return []

    model, fk_col, pk_col, nome_col = GRUPO_MAP[grupo_por]

    # Terapeutas por grupo
    ter_rows = (await db.execute(
        select(
            nome_col.label("grupo"),
            func.count(Terapeuta.pk_terapeuta).label("n_terapeutas"),
        )
        .join(model, fk_col == pk_col)
        .where(Terapeuta.is_active == True)
        .group_by(nome_col)
    )).all()

    grupos = {}
    for r in ter_rows:
        grupos[r.grupo] = {"grupo": r.grupo, "n_terapeutas": r.n_terapeutas}

    # Pacientes ativos médio por grupo (paciente ativo = terapeuta ativo)
    pac_rows = (await db.execute(
        select(
            nome_col.label("grupo"),
            func.count(Paciente.pk_paciente).label("total_pac"),
        )
        .select_from(Paciente)
        .join(Terapeuta, Paciente.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(model, fk_col == pk_col)
        .where(Terapeuta.is_active == True)
        .group_by(nome_col)
    )).all()
    pac_by_grupo = {}
    for r in pac_rows:
        pac_by_grupo[r.grupo] = r.total_pac
        if r.grupo in grupos:
            n = grupos[r.grupo]["n_terapeutas"]
            grupos[r.grupo]["pacientes_ativos_media"] = round(r.total_pac / max(n, 1), 1)

    # Consultas realizadas mês atual por grupo → consultas_por_paciente_mes_media
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())
    cons_mes_rows = (await db.execute(
        select(
            nome_col.label("grupo"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas_mes"),
        )
        .select_from(Consulta)
        .join(Terapeuta, Consulta.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(model, fk_col == pk_col)
        .where(
            Terapeuta.is_active == True,
            extract("month", Consulta.dat_consulta) == now_month,
            extract("year", Consulta.dat_consulta) == now_year,
        )
        .group_by(nome_col)
    )).all()
    for r in cons_mes_rows:
        if r.grupo in grupos:
            pac_total = pac_by_grupo.get(r.grupo, 0)
            grupos[r.grupo]["consultas_por_paciente_mes_media"] = round(
                (r.realizadas_mes or 0) / max(pac_total, 1), 1
            )

    # Delta ORS médio por grupo
    delta_sub = delta_ors_subquery(by_terapeuta=True)
    delta_rows = (await db.execute(
        select(
            nome_col.label("grupo"),
            func.avg(delta_sub.c.delta_ors_medio).label("delta_ors"),
        )
        .select_from(delta_sub)
        .join(Terapeuta, delta_sub.c.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(model, fk_col == pk_col)
        .where(Terapeuta.is_active == True)
        .group_by(nome_col)
    )).all()
    for r in delta_rows:
        if r.grupo in grupos:
            grupos[r.grupo]["delta_ors_medio"] = round(float(r.delta_ors), 2) if r.delta_ors else None

    # Receita média por grupo
    rec_rows = (await db.execute(
        select(
            nome_col.label("grupo"),
            func.sum(Pagamento.vlr_pago).label("receita_total"),
        )
        .select_from(Pagamento)
        .join(Terapeuta, Pagamento.fk_terapeuta_id == Terapeuta.pk_terapeuta)
        .join(model, fk_col == pk_col)
        .where(Terapeuta.is_active == True)
        .group_by(nome_col)
    )).all()
    for r in rec_rows:
        if r.grupo in grupos:
            n = grupos[r.grupo]["n_terapeutas"]
            grupos[r.grupo]["receita_media"] = round(float(r.receita_total or 0) / max(n, 1), 2)

    # Competências médias por grupo
    comp_cols = [func.avg(getattr(Selecao, d)).label(d) for d in DIMENSOES]
    comp_rows = (await db.execute(
        select(nome_col.label("grupo"), *comp_cols)
        .select_from(Selecao)
        .join(Associado, Selecao.fk_associado_avaliado == Associado.pk_associado)
        .join(Terapeuta, Terapeuta.fk_associado == Associado.pk_associado)
        .join(model, fk_col == pk_col)
        .where(Terapeuta.is_active == True)
        .group_by(nome_col)
    )).all()
    for r in comp_rows:
        if r.grupo in grupos:
            grupos[r.grupo]["competencias_medias"] = {
                d: round(float(getattr(r, d)), 2) if getattr(r, d) is not None else None
                for d in DIMENSOES
            }

    result = []
    for g in grupos.values():
        g.setdefault("pacientes_ativos_media", 0.0)
        g.setdefault("consultas_por_paciente_mes_media", 0.0)
        g.setdefault("delta_ors_medio", None)
        g.setdefault("receita_media", 0.0)
        g.setdefault("competencias_medias", {d: None for d in DIMENSOES})
        result.append(g)

    return sorted(result, key=lambda x: x["grupo"] or "")


async def _comparativo_decano(db: AsyncSession) -> list[dict]:
    DecanoAssoc = aliased(Associado)

    ter_rows = (await db.execute(
        select(
            DecanoAssoc.nome.label("grupo"),
            func.count(Terapeuta.pk_terapeuta).label("n_terapeutas"),
        )
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(Terapeuta.is_active == True)
        .group_by(DecanoAssoc.nome)
    )).all()

    grupos = {}
    for r in ter_rows:
        grupos[r.grupo] = {"grupo": r.grupo, "n_terapeutas": r.n_terapeutas}

    # Pacientes ativos (paciente ativo = terapeuta ativo)
    pac_rows = (await db.execute(
        select(
            DecanoAssoc.nome.label("grupo"),
            func.count(Paciente.pk_paciente).label("total_pac"),
        )
        .select_from(Paciente)
        .join(Terapeuta, Paciente.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(Terapeuta.is_active == True)
        .group_by(DecanoAssoc.nome)
    )).all()
    pac_by_grupo = {}
    for r in pac_rows:
        pac_by_grupo[r.grupo] = r.total_pac
        if r.grupo in grupos:
            n = grupos[r.grupo]["n_terapeutas"]
            grupos[r.grupo]["pacientes_ativos_media"] = round(r.total_pac / max(n, 1), 1)

    # Consultas por paciente mês (produtividade)
    now_month = extract("month", func.current_date())
    now_year = extract("year", func.current_date())
    cons_mes_rows = (await db.execute(
        select(
            DecanoAssoc.nome.label("grupo"),
            func.count().filter(Consulta.is_realizado == True).label("realizadas_mes"),
        )
        .select_from(Consulta)
        .join(Terapeuta, Consulta.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(
            Terapeuta.is_active == True,
            extract("month", Consulta.dat_consulta) == now_month,
            extract("year", Consulta.dat_consulta) == now_year,
        )
        .group_by(DecanoAssoc.nome)
    )).all()
    for r in cons_mes_rows:
        if r.grupo in grupos:
            pac_total = pac_by_grupo.get(r.grupo, 0)
            grupos[r.grupo]["consultas_por_paciente_mes_media"] = round(
                (r.realizadas_mes or 0) / max(pac_total, 1), 1
            )

    # Delta ORS médio
    delta_sub = delta_ors_subquery(by_terapeuta=True)
    delta_rows = (await db.execute(
        select(
            DecanoAssoc.nome.label("grupo"),
            func.avg(delta_sub.c.delta_ors_medio).label("delta_ors"),
        )
        .select_from(delta_sub)
        .join(Terapeuta, delta_sub.c.fk_terapeuta == Terapeuta.pk_terapeuta)
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(Terapeuta.is_active == True)
        .group_by(DecanoAssoc.nome)
    )).all()
    for r in delta_rows:
        if r.grupo in grupos:
            grupos[r.grupo]["delta_ors_medio"] = round(float(r.delta_ors), 2) if r.delta_ors else None

    # Receita
    rec_rows = (await db.execute(
        select(
            DecanoAssoc.nome.label("grupo"),
            func.sum(Pagamento.vlr_pago).label("receita_total"),
        )
        .select_from(Pagamento)
        .join(Terapeuta, Pagamento.fk_terapeuta_id == Terapeuta.pk_terapeuta)
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(Terapeuta.is_active == True)
        .group_by(DecanoAssoc.nome)
    )).all()
    for r in rec_rows:
        if r.grupo in grupos:
            n = grupos[r.grupo]["n_terapeutas"]
            grupos[r.grupo]["receita_media"] = round(float(r.receita_total or 0) / max(n, 1), 2)

    # Competências
    comp_cols = [func.avg(getattr(Selecao, d)).label(d) for d in DIMENSOES]
    comp_rows = (await db.execute(
        select(DecanoAssoc.nome.label("grupo"), *comp_cols)
        .select_from(Selecao)
        .join(Associado, Selecao.fk_associado_avaliado == Associado.pk_associado)
        .join(Terapeuta, Terapeuta.fk_associado == Associado.pk_associado)
        .join(DecanoAssoc, Terapeuta.fk_decano == DecanoAssoc.pk_associado)
        .where(Terapeuta.is_active == True)
        .group_by(DecanoAssoc.nome)
    )).all()
    for r in comp_rows:
        if r.grupo in grupos:
            grupos[r.grupo]["competencias_medias"] = {
                d: round(float(getattr(r, d)), 2) if getattr(r, d) is not None else None
                for d in DIMENSOES
            }

    result = []
    for g in grupos.values():
        g.setdefault("pacientes_ativos_media", 0.0)
        g.setdefault("consultas_por_paciente_mes_media", 0.0)
        g.setdefault("delta_ors_medio", None)
        g.setdefault("receita_media", 0.0)
        g.setdefault("competencias_medias", {d: None for d in DIMENSOES})
        result.append(g)

    return sorted(result, key=lambda x: x["grupo"] or "")
