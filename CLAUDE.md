# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Allos Analytics — clinical data analytics platform for Associação Allos (psychology teaching clinic, BH, Brazil). Dashboard for KPIs: therapist performance, ORS outcomes, patient retention, financials.

## Stack
- **Backend:** FastAPI + SQLAlchemy async + Pydantic v2 (`backend/`)
- **Frontend:** React 19 + Vite 8 + TypeScript + Tailwind v4 + Recharts + Framer Motion (`frontend/`)
- **Database:** PostgreSQL on Neon (READ-ONLY access)

## Commands

```bash
# Backend — run dev server
cd backend && uvicorn main:app --reload --port 8000

# Frontend — run dev server (port 5173)
cd frontend && npm run dev

# Frontend — build + typecheck
cd frontend && tsc -b && vite build

# Frontend — lint
cd frontend && npm run lint

# Backend tests
cd backend && python -m pytest tests/ -v
```

## Architecture

### Backend (`backend/`)
Layered architecture: **routers → services → SQLAlchemy models**.

- `main.py` — FastAPI app, CORS config, router registration
- `config.py` — pydantic-settings (`Settings`), reads `.env`
- `database.py` — async engine + session factory (`get_db` dependency)
- `models/` — SQLAlchemy ORM classes mapping existing DB tables (never create new tables)
- `schemas/` — Pydantic v2 response models for every endpoint
- `services/` — all business logic and DB queries live here; routers only call services
- `services/_helpers.py` — shared helpers: `paciente_ativo_filter()`, `delta_ors_subquery()`, `SEM_TERAPEUTA_ID = 73`
- `routers/` — endpoint definitions: dashboard, terapeutas, comparativo, clinico, financeiro, filtros, auth
- `auth/` — JWT auth with `get_current_user` dependency (HTTPBearer)

### Frontend (`frontend/src/`)
- `api/client.ts` — axios instance (baseURL `http://localhost:8000/api`), auto-attaches JWT, redirects to `/login` on 401
- `pages/` — route pages: Dashboard, Terapeutas, TerapeutaDetalhe, Comparativo, Resultados, Financeiro, Login
- `hooks/` — data-fetching hooks (one per domain: `useDashboard`, `useTerapeutas`, `useComparativo`, etc.)
- `components/charts/` — Recharts wrappers (ORS, consultas, financeiro, etc.)
- `components/ui/` — shared UI primitives (FilterBar, KpiCard, Badge, Skeleton, TabBar)
- `components/layout/` — Layout shell with Sidebar + Header
- `contexts/AuthContext.tsx` — auth state (token + role in localStorage)
- `types/` — TypeScript interfaces matching backend schemas

### Data flow
Frontend hooks call `api.get('/endpoint')` → backend router → service queries DB → Pydantic schema response.

## Critical rules

1. **LGPD compliance:** never return patient names in the API. Data must always be aggregated.
2. **READ-ONLY database:** only SELECT queries. Zero INSERT/UPDATE/DELETE. Do not create tables.
3. **Table name with accent:** `__tablename__ = 'avaliação'` (the avaliação table has an accent).
4. **Decimal fields:** `vlr_pago` and `vlr_sessao` are NUMERIC — convert to `float` in Pydantic schemas.
5. **Async everywhere:** `async def`, `AsyncSession`, `create_async_engine`. Use `select()` + explicit joins, never lazy loading.
6. **Schemas required:** every endpoint must return a Pydantic response model, never raw dicts.

## Business rules (IMPORTANT)

- **Active patient** = patient whose `fk_terapeuta` points to an active therapist. `fk_terapeuta = 73` ("Sem Terapeuta") or inactive therapist → patient is inactive. Do NOT use `is_active` field alone. Use `paciente_ativo_filter()` from `services/_helpers.py`.
- **ORS metric** = delta between ENTRY and EXIT evaluations of the same patient (exit ORS − entry ORS). The main metric is the average variation, not the absolute ORS score. Use `delta_ors_subquery()` from `_helpers.py`.
- **Productivity** = consultations performed per active patient per month (average). Realization rate (%) alone is misleading.

## Known gotchas

- `fk_decano` points to `associados`, not `terapeutas`
- Some lookup tables have 0 rows (clinicas, modalidades) — handle `None`
- Dashboard uses cache with TTL 5min (cachetools)

## Reference docs
- Full spec + endpoints + DB schema: `docs/SPEC.md`
- Detailed database schema: `docs/DATABASE.md`
- Design system / visual: `docs/DESIGN.md`
- Phase prompts: `docs/prompts/`

## Workflow
- Always test backend endpoint before moving to the next.
- Commit after each functional endpoint.

## Funcionalidades removidas
- Competências/Seleção: a tabela `selecao` e `supervisoes` NÃO são usadas. Não criar endpoints, páginas ou componentes relacionados. A página /competencias foi removida.
