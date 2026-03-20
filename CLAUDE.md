# Allos Analytics

Plataforma de análise de dados clínicos da Associação Allos (clínica-escola de psicologia, BH).

## Stack
- Backend: FastAPI + SQLAlchemy async + Pydantic v2 (`backend/`)
- Frontend: React 19 + Vite + TypeScript + Tailwind + Recharts + Framer Motion (`frontend/`)
- Banco: PostgreSQL Neon (READ-ONLY)

## Regras críticas
- LGPD: nunca retornar nome de paciente na API. Dados sempre agregados.
- READ-ONLY: apenas SELECT no banco Hamilton. Zero INSERT/UPDATE/DELETE.
- A tabela de avaliação tem acento: `__tablename__ = 'avaliação'`
- `vlr_pago` e `vlr_sessao` são NUMERIC → converter para float no Pydantic.

## Conexão do banco
```python
DATABASE_URL = 'postgresql+asyncpg://hamiton_owner:npg_9d7LbBCKmPki@ep-soft-bread-a5rn2ris-pooler.us-east-2.aws.neon.tech/hamiton?sslmode=require'
```

## Comandos
```bash
# Backend
cd backend && uvicorn main:app --reload --port 8000

# Frontend
cd frontend && npm run dev

# Testar backend
cd backend && python -m pytest tests/ -v
```

## Docs de referência
- Spec completa + endpoints + schema: `docs/SPEC.md`
- Schema do banco detalhado: `docs/DATABASE.md`
- Design system e visual: `docs/DESIGN.md`
- Prompt por fase: `docs/prompts/`

## Workflow
- Sempre rodar backend e testar endpoint antes de avançar para o próximo.
- Commitar após cada endpoint funcional.
- Não criar tabelas no banco — é read-only.
- Usar joins explícitos, nunca lazy loading.

## Regras de negócio (IMPORTANTE)
- Paciente ativo = paciente que tem fk_terapeuta apontando para um terapeuta ativo. Paciente "sem terapeuta" ou com terapeuta inativo = inativo. NÃO usar o campo is_active isoladamente.
- ORS relevante = delta entre avaliação de ENTRADA e avaliação de SAÍDA do mesmo paciente. Métrica principal é a variação média (ORS saída - ORS entrada), não o ORS absoluto.
- Métrica de produtividade = consultas realizadas por paciente ativo por mês (média). Taxa de realização (%) sozinha é enganosa — terapeuta com 100% mas 1 consulta no mês não está produzindo.
