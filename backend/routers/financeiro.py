from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.financeiro import FinanceiroResponse, TopTerapeutaReceita
from services.financeiro_service import get_financeiro, get_top_terapeutas_receita

router = APIRouter(prefix="/api", tags=["financeiro"])


@router.get("/financeiro", response_model=FinanceiroResponse)
async def financeiro(
    terapeuta_id: int | None = Query(None),
    periodo: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_financeiro(db, terapeuta_id=terapeuta_id, periodo=periodo, associado_id=current_user.get("associado_id"))


@router.get("/financeiro/top-terapeutas", response_model=list[TopTerapeutaReceita])
async def top_terapeutas(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_top_terapeutas_receita(db, limit=limit, associado_id=current_user.get("associado_id"))
