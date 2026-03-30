from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.terapeuta import TerapeutasResponse
from schemas.terapeuta_detalhe import TerapeutaDetalheResponse
from services.terapeuta_service import get_terapeutas
from services.terapeuta_detalhe_service import get_terapeuta_detalhe

router = APIRouter(prefix="/api", tags=["terapeutas"])


@router.get("/terapeutas", response_model=TerapeutasResponse)
async def terapeutas(
    nucleo: int | None = Query(None),
    abordagem: int | None = Query(None),
    decano: int | None = Query(None),
    ativo: bool | None = Query(None),
    min_pacientes: int | None = Query(1),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    # Decano users always see only their own therapists
    associado_id = current_user.get("associado_id")
    if associado_id is not None:
        decano = associado_id
    lista = await get_terapeutas(db, nucleo=nucleo, abordagem=abordagem, decano=decano, ativo=ativo, min_pacientes=min_pacientes)
    return {"terapeutas": lista}


@router.get("/terapeutas/{terapeuta_id}", response_model=TerapeutaDetalheResponse)
async def terapeuta_detalhe(
    terapeuta_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    result = await get_terapeuta_detalhe(db, terapeuta_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Terapeuta não encontrado")
    return result
