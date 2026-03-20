from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.comparativo import ComparativoResponse
from services.comparativo_service import get_comparativo

router = APIRouter(prefix="/api", tags=["comparativo"])


@router.get("/comparativo", response_model=ComparativoResponse)
async def comparativo(
    grupo_por: str = Query("nucleo", pattern="^(nucleo|abordagem|decano|clinica|modalidade)$"),
    db: AsyncSession = Depends(get_db),
):
    grupos = await get_comparativo(db, grupo_por)
    return {"grupo_por": grupo_por, "grupos": grupos}
