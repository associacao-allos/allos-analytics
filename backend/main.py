from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from routers import filtros, dashboard, terapeutas, comparativo, clinico, competencias, financeiro, auth

app = FastAPI(title="Allos Analytics", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(filtros.router)
app.include_router(dashboard.router)
app.include_router(terapeutas.router)
app.include_router(comparativo.router)
app.include_router(clinico.router)
app.include_router(competencias.router)
app.include_router(financeiro.router)


@app.get("/")
async def root():
    return {"status": "ok", "app": "Allos Analytics"}
