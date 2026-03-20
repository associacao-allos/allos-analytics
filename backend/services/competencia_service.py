from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from models import Selecao, Terapeuta, Associado

DIMENSOES = [
    "estagio_mudanca", "estrutura", "encerramento", "acolhimento",
    "seguranca_terapeuta", "seguranca_metodo", "aprofundar",
    "hipoteses", "interpretacao", "frase_timing", "corpo_setting",
    "insight_potencia",
]


async def get_competencias(db: AsyncSession, terapeuta_id: int) -> dict | None:
    # Buscar fk_associado do terapeuta + nome
    ter_row = (await db.execute(
        select(Terapeuta.fk_associado, Associado.nome)
        .join(Associado, Terapeuta.fk_associado == Associado.pk_associado)
        .where(Terapeuta.pk_terapeuta == terapeuta_id)
    )).first()

    if ter_row is None:
        return None

    fk_associado = ter_row.fk_associado

    # Scores individuais (média das avaliações deste terapeuta)
    cols = [func.avg(getattr(Selecao, d)).label(d) for d in DIMENSOES]
    score_row = (await db.execute(
        select(*cols).where(Selecao.fk_associado_avaliado == fk_associado)
    )).one()

    scores = {
        d: round(float(getattr(score_row, d)), 2) if getattr(score_row, d) is not None else None
        for d in DIMENSOES
    }

    # Média geral (todos os terapeutas)
    media_row = (await db.execute(select(*cols))).one()
    media_geral = {
        d: round(float(getattr(media_row, d)), 2) if getattr(media_row, d) is not None else None
        for d in DIMENSOES
    }

    # Histórico (cada avaliação individual)
    hist_rows = (await db.execute(
        select(
            func.to_char(Selecao.created_at, "YYYY-MM-DD").label("data"),
            *[getattr(Selecao, d).label(d) for d in DIMENSOES],
        )
        .where(Selecao.fk_associado_avaliado == fk_associado)
        .order_by(Selecao.created_at)
    )).all()

    historico = [
        {
            "data": r.data,
            "scores": {
                d: getattr(r, d) for d in DIMENSOES
            },
        }
        for r in hist_rows
    ]

    return {
        "terapeuta_id": terapeuta_id,
        "nome": ter_row.nome,
        "scores": scores,
        "media_geral": media_geral,
        "historico": historico,
    }


async def get_competencias_all(db: AsyncSession) -> dict:
    """Retorna scores de competências de todos os terapeutas avaliados + rankings."""
    # Média por terapeuta avaliado
    cols = [func.avg(getattr(Selecao, d)).label(d) for d in DIMENSOES]
    rows = (await db.execute(
        select(
            Selecao.fk_associado_avaliado,
            Associado.nome,
            *cols,
        )
        .join(Associado, Selecao.fk_associado_avaliado == Associado.pk_associado)
        .where(Selecao.fk_associado_avaliado.isnot(None))
        .group_by(Selecao.fk_associado_avaliado, Associado.nome)
    )).all()

    terapeutas = []
    for r in rows:
        scores = {
            d: round(float(getattr(r, d)), 2) if getattr(r, d) is not None else None
            for d in DIMENSOES
        }
        terapeutas.append({
            "associado_id": r.fk_associado_avaliado,
            "nome": r.nome,
            "scores": scores,
        })

    # Média geral (todos)
    media_row = (await db.execute(select(*cols))).one()
    media_geral = {
        d: round(float(getattr(media_row, d)), 2) if getattr(media_row, d) is not None else None
        for d in DIMENSOES
    }

    # Rankings por dimensão (top 5)
    rankings = {}
    for d in DIMENSOES:
        sorted_t = sorted(
            [t for t in terapeutas if t["scores"].get(d) is not None],
            key=lambda x: x["scores"][d],
            reverse=True,
        )
        rankings[d] = [
            {"nome": t["nome"], "score": t["scores"][d]}
            for t in sorted_t[:5]
        ]

    return {
        "terapeutas": terapeutas,
        "media_geral": media_geral,
        "rankings": rankings,
    }
