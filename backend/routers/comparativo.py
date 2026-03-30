from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.comparativo import ComparativoResponse
from services.comparativo_service import get_comparativo

router = APIRouter(prefix="/api", tags=["comparativo"])


@router.get("/comparativo", response_model=ComparativoResponse)
async def comparativo(
    grupo_por: str = Query("nucleo", pattern="^(nucleo|abordagem|decano|clinica|modalidade)$"),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") == "decano":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acesso negado")
    grupos = await get_comparativo(db, grupo_por)
    return {"grupo_por": grupo_por, "grupos": grupos}
