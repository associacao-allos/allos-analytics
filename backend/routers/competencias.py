from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.competencias import CompetenciasResponse, CompetenciasAllResponse
from services.competencia_service import get_competencias, get_competencias_all

router = APIRouter(prefix="/api", tags=["competencias"])


@router.get("/competencias", response_model=CompetenciasAllResponse)
async def competencias_all(
    db: AsyncSession = Depends(get_db),
):
    return await get_competencias_all(db)


@router.get("/competencias/{terapeuta_id}", response_model=CompetenciasResponse)
async def competencias(
    terapeuta_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await get_competencias(db, terapeuta_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Terapeuta não encontrado")
    return result
