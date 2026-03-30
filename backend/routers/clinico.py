from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.clinico import ORSResponse, RetencaoResponse
from services.clinico_service import get_ors, get_retencao

router = APIRouter(prefix="/api/clinico", tags=["clinico"])


@router.get("/ors", response_model=ORSResponse)
async def ors(
    terapeuta_id: int | None = Query(None),
    nucleo: int | None = Query(None),
    periodo: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_ors(db, terapeuta_id=terapeuta_id, nucleo=nucleo, periodo=periodo, associado_id=current_user.get("associado_id"))


@router.get("/retencao", response_model=RetencaoResponse)
async def retencao(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_retencao(db, associado_id=current_user.get("associado_id"))
