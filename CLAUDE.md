# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Allos Analytics — clinical data analytics platform for Associação Allos (psychology teaching clinic, BH, Brazil). Dashboard for KPIs: therapist performance, ORS outcomes, patient retention, financials, supervision tracking.

## Stack
- **Backend:** FastAPI + SQLAlchemy async + Pydantic v2 (`backend/`)
- **Frontend:** React 19 + Vite 8 + TypeScript + Tailwind v4 + Recharts + Framer Motion (`frontend/`)
- **Database:** PostgreSQL on Neon (READ-ONLY access)

## Environment setup
Backend reads `.env` via pydantic-settings (`backend/config.py`). Required variables:
- `DATABASE_URL` — PostgreSQL connection string (Neon, async: `postgresql+asyncpg://...`)
- `JWT_SECRET` — secret key for JWT token signing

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

# Backend — run all tests
cd backend && python -m pytest tests/ -v

# Backend — run single test
cd backend && python -m pytest tests/test_file.py::test_name -v
```

## Architecture

### Backend (`backend/`)
Layered architecture: **routers → services → SQLAlchemy models**.

- `main.py` — FastAPI app, CORS config, router registration
- `config.py` — pydantic-settings (`Settings`), reads `.env`
- `database.py` — async engine + session factory (`get_db` dependency), pool_size=5, max_overflow=10
- `models/` — SQLAlchemy ORM classes mapping existing DB tables (never create new tables)
- `schemas/` — Pydantic v2 response models for every endpoint
- `services/` — all business logic and DB queries live here; routers only call services
- `services/_helpers.py` — shared helpers and constants (see below)
- `routers/` — endpoint definitions: dashboard, terapeutas, comparativo, clinico, financeiro, supervisao, filtros, auth
- `auth/` — JWT auth with `get_current_user` dependency (HTTPBearer)

**Shared helpers (`services/_helpers.py`):**
- `SEM_TERAPEUTA_ID = 73` — placeholder therapist, always exclude from metrics
- `ORIGEM_REENCAMINHAMENTO = "REENCAMINHADO"` — exclude from first-session time metrics
- `CAPTACOES_IGNORAR_PAGAMENTO = [13, 46]` — exclude Prefeitura patients from payment metrics
- `paciente_ativo_filter()` — checks fk_terapeuta != 73 AND terapeuta.is_active == True
- `paciente_pagamento_filter()` — excludes specific captation sources from payment calcs
- `delta_ors_subquery()` — window-function-based ORS delta (first vs last evaluation)
- `consultas_por_paciente_mes_subquery()` — consultations per active patient for a month
- `pagamento_mes_subquery()` — distinct patients with payments in a month

**Router endpoint pattern:**
```python
@router.get("/endpoint", response_model=SchemaResponse)
async def get_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    filtro: str | None = Query(None)
):
    return await service.get_data(db, filtro)
```

### Frontend (`frontend/src/`)
- `api/client.ts` — axios instance (baseURL `http://localhost:8000/api`), auto-attaches JWT, redirects to `/login` on 401
- `pages/` — route pages: Dashboard, Terapeutas, TerapeutaDetalhe, Comparativo, Resultados, Financeiro, Supervisao, SupervisaoDetalhe, Login
- `hooks/` — data-fetching hooks (one per domain: `useDashboard`, `useTerapeutas`, `useComparativo`, `useSupervision`, etc.)
- `components/charts/` — Recharts wrappers (ORS, consultas, financeiro, etc.)
- `components/tables/` — RankingTable, TerapeutasTable
- `components/cards/` — KpiCard, KpiCardSkeleton
- `components/ui/` — shared UI primitives (FilterBar, InfoTooltip, Badge, Skeleton, TabBar, ChipSelector, CapacityGauge)
- `components/layout/` — Layout shell with Sidebar + Header
- `contexts/AuthContext.tsx` — auth state (token + role in localStorage)
- `types/` — TypeScript interfaces matching backend schemas
- `utils/` — shared helpers: `formatters.ts` (number/currency/date), `metricTooltips.ts` (KPI descriptions), `colors.ts` (palette), `chartStyles.ts` (Recharts defaults)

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
- Cons./pac./mês: sempre mostrar mês atual + 2 meses anteriores. Terapeutas frequentemente registram sessões no início do mês seguinte, então o mês atual isolado é enganoso.
- Pagamento no mês: paciente tem registro na tabela pagamento com dat_pagamento naquele mês (independente de status_nfs ou vlr_pago).
- Paciente consolidado: tem registros em pagamento em 2 ou mais meses distintos (COUNT DISTINCT DATE_TRUNC('month', dat_pagamento) >= 2).
- Novos pacientes: identificar por pacientes.created_at no mês.
- Tempo até primeira sessão: pacientes.created_at → primeira consulta (MIN(consultas.dat_consulta) WHERE is_realizado=true). Desconsiderar pacientes com origem_paciente indicando reencaminhamento.
- "Sem Terapeuta" (pk=73) é placeholder, sempre excluir de métricas.
- Cálculo de pagamento: excluir pacientes com fk_captacao IN (13, 46) — são pacientes da Prefeitura (Bela Vista de Minas e Materlândia) que não pagam ou o pagamento vem da prefeitura. Esses pacientes não entram no cálculo de % pagamento nem de pacientes consolidados.
- Lista de terapeutas: terapeutas com 0 pacientes ativos ficam ocultos por padrão. Adicionar toggle "Mostrar terapeutas sem pacientes" (default: desligado).

## Known gotchas

- `fk_decano` points to `associados`, not `terapeutas`
- Some lookup tables have 0 rows (clinicas, modalidades) — handle `None`
- Dashboard uses cache with TTL 5min (cachetools)
- No backend tests exist yet — the pytest commands above are the intended convention

## Reference docs
- Full spec + endpoints + DB schema: `docs/SPEC.md`
- Detailed database schema: `docs/DATABASE.md`
- Business rules + metric definitions: `docs/REGRAS_NEGOCIO.md`
- Design system / visual: `docs/DESIGN.md`
- Phase prompts: `docs/prompts/`

## Workflow
- Always test backend endpoint before moving to the next.
- Commit after each functional endpoint.

## Funcionalidades removidas
- Competências/Seleção: a tabela `selecao` e `supervisoes` NÃO são usadas. Não criar endpoints, páginas ou componentes relacionados. A página /competencias foi removida.
