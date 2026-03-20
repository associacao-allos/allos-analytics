# Fase 1 — Backend: Setup + Endpoints Core

Leia `docs/DATABASE.md` para o schema completo do banco.

## Objetivo
Criar o backend FastAPI em `backend/` com conexão ao banco Hamilton (Neon), models SQLAlchemy e os 3 primeiros endpoints.

## Passo a passo

### 1. Setup do projeto
Crie `backend/` com:
- `requirements.txt`: fastapi, uvicorn[standard], sqlalchemy[asyncio], asyncpg, pydantic-settings, python-jose[cryptography], passlib[bcrypt], cachetools
- `config.py`: Settings com DATABASE_URL, JWT_SECRET, CORS_ORIGINS via env vars
- `database.py`: async engine com `create_async_engine`, sessionmaker, dependency `get_db`
- `main.py`: FastAPI app com CORS (localhost:5173), include routers

### 2. Models SQLAlchemy
Crie `models/` com classes para TODAS as tabelas relevantes (ver docs/DATABASE.md).
Atenção especial:
- `class Avaliacao(Base): __tablename__ = 'avaliação'` ← acento!
- Relacionamentos com `relationship()` onde fizer sentido
- Não crie tabelas — apenas mapeie as existentes

### 3. Primeiro endpoint: GET /api/filtros
Response:
```json
{"nucleos": [{"id": 1, "nome": "..."}], "abordagens": [...], "decanos": [{"id": 1, "nome": "..."}], "clinicas": [...], "modalidades": [...]}
```
Decanos = associados que são referenciados como fk_decano em terapeutas (SELECT DISTINCT).

### 4. GET /api/dashboard
KPIs globais + trends 12 meses. Ver `docs/SPEC.md` seção de endpoints para schema de response.

### 5. GET /api/terapeutas
Lista com filtros (nucleo, abordagem, decano, ativo) e métricas resumidas por terapeuta.

### 6. Testar
Rode `uvicorn main:app --reload --port 8000` e teste cada endpoint com curl ou browser.
Faça commit após cada endpoint funcional.
