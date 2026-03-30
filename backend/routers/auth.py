from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from schemas.auth import LoginRequest, LoginResponse
from auth.users import authenticate
from auth.jwt_handler import create_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    user = await authenticate(body.username, body.password, db)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciais inválidas",
        )
    token = create_token({
        "sub": user["username"],
        "role": user["role"],
        "associado_id": user.get("associado_id"),
    })
    return {
        "access_token": token,
        "role": user["role"],
        "associado_id": user.get("associado_id"),
        "nome": user.get("nome"),
    }
