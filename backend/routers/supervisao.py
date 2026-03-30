from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from auth.dependencies import get_current_user
from schemas.supervisao import SupervisaoTerapeutasResponse, SupervisaoPacientesResponse
from services.supervisao_service import get_supervisao_terapeutas, get_supervisao_pacientes

router = APIRouter(prefix="/api/supervisao", tags=["supervisao"])


@router.get("/terapeutas", response_model=SupervisaoTerapeutasResponse)
async def supervisao_terapeutas(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    role = current_user["role"]
    if role not in ("coordenacao", "decano", "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acesso negado")
    associado_id = current_user.get("associado_id")
    return await get_supervisao_terapeutas(db, associado_id=associado_id)


@router.get("/terapeutas/{terapeuta_id}/pacientes", response_model=SupervisaoPacientesResponse)
async def supervisao_pacientes(
    terapeuta_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    role = current_user["role"]
    if role not in ("coordenacao", "decano", "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acesso negado")
    associado_id = current_user.get("associado_id")
    result = await get_supervisao_pacientes(db, terapeuta_id, associado_id=associado_id)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Terapeuta não encontrado")
    return result
