# Backend — FastAPI

## Estrutura
```
backend/
├── main.py              # App + CORS + lifespan
├── config.py            # pydantic-settings
├── database.py          # async engine + session
├── models/              # SQLAlchemy ORM
├── schemas/             # Pydantic response models
├── routers/             # Endpoints
├── services/            # Business logic + queries
├── auth/                # JWT
└── requirements.txt
```

## Convenções
- Async em tudo: `async def`, `AsyncSession`, `create_async_engine`
- Models refletem tabelas existentes (não cria tabelas novas)
- Services encapsulam queries — routers só chamam services
- Schemas Pydantic para toda response (nunca retornar dict cru)
- Queries sempre com `select()` + joins explícitos
- Cache TTL 5min no dashboard (cachetools)

## Padrão de endpoint
```python
@router.get("/endpoint", response_model=SchemaResponse)
async def get_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    filtro: str | None = Query(None)
):
    return await service.get_data(db, filtro)
```

## Armadilhas conhecidas
- Tabela `avaliação` tem acento no nome
- `vlr_pago` é Decimal → converter para float
- Algumas lookup tables têm 0 rows (clinicas, modalidades) — tratar None
- `fk_decano` aponta para `associados`, não para `terapeutas`
