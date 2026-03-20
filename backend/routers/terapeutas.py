from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.terapeuta import TerapeutasResponse
from services.terapeuta_service import get_terapeutas

router = APIRouter(prefix="/api", tags=["terapeutas"])


@router.get("/terapeutas", response_model=TerapeutasResponse)
async def terapeutas(
    nucleo: int | None = Query(None),
    abordagem: int | None = Query(None),
    decano: int | None = Query(None),
    ativo: bool | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    lista = await get_terapeutas(db, nucleo=nucleo, abordagem=abordagem, decano=decano, ativo=ativo)
    return {"terapeutas": lista}
