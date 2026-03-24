from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models import Nucleo, Abordagem, Clinica, Modalidade, Associado, Terapeuta
from services._cache import cached


@cached("filtros")
async def get_filtros(db: AsyncSession) -> dict:
    # Nucleos
    result = await db.execute(select(Nucleo.pk_nucleo, Nucleo.nucleo))
    nucleos = [{"id": r.pk_nucleo, "nome": r.nucleo} for r in result.all()]

    # Abordagens
    result = await db.execute(select(Abordagem.pk_abordagem, Abordagem.abordagem))
    abordagens = [{"id": r.pk_abordagem, "nome": r.abordagem} for r in result.all()]

    # Clinicas
    result = await db.execute(select(Clinica.pk_clinica, Clinica.clinica))
    clinicas = [{"id": r.pk_clinica, "nome": r.clinica} for r in result.all()]

    # Modalidades
    result = await db.execute(select(Modalidade.pk_modalidade, Modalidade.modalidade))
    modalidades = [{"id": r.pk_modalidade, "nome": r.modalidade} for r in result.all()]

    # Decanos: associados referenciados como fk_decano em terapeutas
    decano_ids_subq = (
        select(Terapeuta.fk_decano)
        .where(Terapeuta.fk_decano.is_not(None))
        .distinct()
        .scalar_subquery()
    )
    result = await db.execute(
        select(Associado.pk_associado, Associado.nome)
        .where(Associado.pk_associado.in_(
            select(Terapeuta.fk_decano)
            .where(Terapeuta.fk_decano.is_not(None))
            .distinct()
        ))
        .order_by(Associado.nome)
    )
    decanos = [{"id": r.pk_associado, "nome": r.nome} for r in result.all()]

    return {
        "nucleos": nucleos,
        "abordagens": abordagens,
        "decanos": decanos,
        "clinicas": clinicas,
        "modalidades": modalidades,
    }
