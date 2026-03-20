from fastapi import APIRouter, HTTPException, status
from schemas.auth import LoginRequest, LoginResponse
from auth.users import authenticate
from auth.jwt_handler import create_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(body: LoginRequest):
    user = authenticate(body.username, body.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciais inválidas",
        )
    token = create_token({"sub": user["username"], "role": user["role"]})
    return {"access_token": token, "role": user["role"]}
