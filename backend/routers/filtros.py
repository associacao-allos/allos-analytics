from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.filtros import FiltrosResponse
from services.filtros_service import get_filtros

router = APIRouter(prefix="/api", tags=["filtros"])


@router.get("/filtros", response_model=FiltrosResponse)
async def filtros(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_filtros(db)
