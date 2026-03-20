# Allos Analytics — PRD & Claude Code Prompt

## 1. Visão geral do projeto

**Nome:** Allos Analytics (codinome: "Lupa")
**Objetivo:** Plataforma de análise de dados clínicos da Associação Allos para coordenação, decanos e equipe administrativa. Permite análise comparativa entre terapeutas, grupos e temporal, alimentando decisões sobre formação, supervisão e qualidade clínica.

**Stack:**
- **Frontend:** React 19 + Vite + Tailwind CSS + Recharts (gráficos) + Framer Motion (animações)
- **Backend:** FastAPI (Python 3.12) + SQLAlchemy (async) + Pydantic v2
- **Banco:** PostgreSQL (Neon) — conexão READ-ONLY ao banco Hamilton de produção
- **Deploy:** Frontend no GitHub Pages | Backend no Railway (ou Render)

**Princípio LGPD:** O backend NUNCA expõe dados individuais de pacientes. Toda resposta da API é agregada. Nomes de pacientes nunca trafegam. Terapeutas são identificados por nome apenas para usuários autenticados com permissão.

---

## 2. Estrutura do banco de dados Hamilton

### Tabelas-chave para analytics

```
TERAPEUTAS (76 registros)
├── pk_terapeuta, is_active, pacientes_max
├── fk_abordagem → abordagens (ex: TCC, Psicanálise)
├── fk_associado → associados (nome, email, faculdade, sexo)
├── fk_clinica → clinicas
├── fk_decano → associados (supervisor/decano)
├── fk_modalidade → modalidades (presencial, online)
└── fk_nucleo → nucleos (agrupamento organizacional)

CONSULTAS (5.429 registros) — tabela mais volumosa
├── pk_consulta, dat_consulta, is_realizado, is_primeira_consulta, is_cont
├── fk_paciente → pacientes
└── fk_terapeuta → terapeutas

AVALIAÇÃO (176 registros) — scores ORS do paciente
├── individual (1-10), interpessoal (1-10), social (1-10), geral (1-10)
├── qualidade_geral, continuar_terapeuta (bool), continuar_allos (bool)
├── momento (ex: "1ª avaliação", "alta"), status, dat_avaliacao
├── fk_paciente, fk_terapeuta
├── fk_consulta_id → consultas (avaliação vinculada a sessão)
└── fk_altadesistencia_id → altadesistencia (avaliação de encerramento)

ALTADESISTENCIA (228 registros) — encerramentos
├── dat_sessao, cancelador, motivo_cancel, momento
├── alta_desistencia (tipo: "alta" ou "desistência")
├── fk_paciente, fk_terapeuta

PAGAMENTO (1.110 registros)
├── vlr_pago, dat_pagamento, status_nfs
├── fk_paciente_id, fk_terapeuta_id

SELEÇÃO (227 registros) — avaliação de competências clínicas (12 dimensões)
├── estagio_mudanca, estrutura, encerramento, acolhimento
├── seguranca_terapeuta, seguranca_metodo, aprofundar
├── hipoteses, interpretacao, frase_timing, corpo_setting, insight_potencia
├── fk_associado_avaliado → associados
├── fk_terapeuta_avaliador → terapeutas
└── observacao, nome

SUPERVISÕES (8 registros)
├── clareza, etica, desenvolvimento, indicadores, nota_geral
├── fk_supervisor_id → associados
└── fk_terapeuta_id → terapeutas

MATCH (96 registros) — pareamento paciente-terapeuta
├── dat_consulta, tipo
├── fk_paciente, fk_terapeuta

PACIENTES (490 registros)
├── nome, vlr_sessao, is_active, status_atendimento, origem_paciente
├── tipo_pagamento, dia_semana_padrao, hora_padrao
├── fk_terapeuta, fk_captacao → captacoes, fk_clinica, fk_modalidade

CAPTAÇÕES (14 registros) — canais de entrada
├── nome, is_active

PRINCIPAIS_HORARIODISPONIVEL (79 registros)
├── dia_semana, hora_inicio, hora_fim
└── fk_terapeuta_id
```

### String de conexão

```python
DATABASE_URL = 'postgresql://hamiton_owner:npg_9d7LbBCKmPki@ep-soft-bread-a5rn2ris-pooler.us-east-2.aws.neon.tech/hamiton?sslmode=require'
```

> ⚠️ APENAS SELECT. Nunca INSERT, UPDATE ou DELETE.

---

## 3. Métricas deriváveis (por terapeuta)

### 3.1 Volume clínico
| Métrica | Query base |
|---------|-----------|
| Total de consultas | `COUNT(consultas) WHERE fk_terapeuta = X` |
| Consultas realizadas | `COUNT WHERE is_realizado = true` |
| Taxa de realização | `realizadas / total` |
| Primeiras consultas | `COUNT WHERE is_primeira_consulta = true` |
| Consultas contínuas | `COUNT WHERE is_cont = true` |
| Pacientes ativos | `COUNT(pacientes) WHERE fk_terapeuta = X AND is_active = true` |
| Capacidade usada | `pacientes_ativos / pacientes_max` |
| Consultas/mês (trend) | `GROUP BY DATE_TRUNC('month', dat_consulta)` |

### 3.2 Retenção e desfecho
| Métrica | Query base |
|---------|-----------|
| Total altas | `COUNT(altadesistencia) WHERE alta_desistencia = 'alta'` |
| Total desistências | `COUNT WHERE alta_desistencia = 'desistência'` |
| Razão alta/desistência | `altas / desistências` |
| Tempo médio de tratamento | `AVG(altadesistencia.dat_sessao - pacientes.created_at)` |
| Taxa de retenção | `pacientes_ativos / (ativos + encerrados)` |
| Motivos de cancelamento | `GROUP BY motivo_cancel` |
| Cancelador predominante | `GROUP BY cancelador` |

### 3.3 Qualidade clínica (ORS)
| Métrica | Query base |
|---------|-----------|
| ORS médio (individual) | `AVG(avaliação.individual) WHERE fk_terapeuta = X` |
| ORS médio (interpessoal) | `AVG(avaliação.interpessoal)` |
| ORS médio (social) | `AVG(avaliação.social)` |
| ORS médio (geral) | `AVG(avaliação.geral)` |
| Satisfação geral | `AVG(qualidade_geral)` |
| % quer continuar c/ terapeuta | `AVG(continuar_terapeuta::int) * 100` |
| % quer continuar na Allos | `AVG(continuar_allos::int) * 100` |
| Evolução ORS por momento | `GROUP BY momento ORDER BY dat_avaliacao` |
| Delta ORS (1ª vs última) | Subquery comparando primeira e última avaliação |

### 3.4 Competências clínicas (Seleção)
As 12 dimensões são scores inteiros. Radar chart ideal.

| Dimensão | Campo |
|----------|-------|
| Estágio de mudança | `estagio_mudanca` |
| Estrutura | `estrutura` |
| Encerramento | `encerramento` |
| Acolhimento | `acolhimento` |
| Segurança (terapeuta) | `seguranca_terapeuta` |
| Segurança (método) | `seguranca_metodo` |
| Aprofundar | `aprofundar` |
| Hipóteses | `hipoteses` |
| Interpretação | `interpretacao` |
| Frase/timing | `frase_timing` |
| Corpo/setting | `corpo_setting` |
| Insight/potência | `insight_potencia` |

### 3.5 Financeiro
| Métrica | Query base |
|---------|-----------|
| Receita por terapeuta | `SUM(pagamento.vlr_pago) WHERE fk_terapeuta_id = X` |
| Receita/mês (trend) | `GROUP BY DATE_TRUNC('month', dat_pagamento)` |
| Ticket médio | `AVG(vlr_pago)` |
| Status NFS | `GROUP BY status_nfs` |
| Inadimplência estimada | consultas realizadas sem pagamento correspondente |

### 3.6 Dimensões de corte (para comparações entre grupos)
| Dimensão | Fonte |
|----------|-------|
| Núcleo | `terapeutas.fk_nucleo → nucleos.nucleo` |
| Abordagem | `terapeutas.fk_abordagem → abordagens.abordagem` |
| Decano (supervisor) | `terapeutas.fk_decano → associados.nome` |
| Clínica | `terapeutas.fk_clinica → clinicas.clinica` |
| Modalidade | `terapeutas.fk_modalidade → modalidades.modalidade` |
| Faculdade | `associados.faculdade` |
| Sexo | `associados.sexo` |
| Coorte temporal | `terapeutas.created_at` agrupado por mês/trimestre |

---

## 4. Arquitetura do backend (FastAPI)

### 4.1 Estrutura de pastas

```
backend/
├── main.py                    # FastAPI app + CORS
├── config.py                  # Settings via pydantic-settings
├── database.py                # Async SQLAlchemy engine + session
├── models/                    # SQLAlchemy ORM models (reflect=True)
│   ├── __init__.py
│   ├── terapeuta.py
│   ├── consulta.py
│   ├── avaliacao.py
│   ├── paciente.py
│   ├── pagamento.py
│   ├── altadesistencia.py
│   ├── selecao.py
│   ├── supervisao.py
│   └── lookup.py              # abordagens, nucleos, clinicas, modalidades, captacoes
├── schemas/                   # Pydantic response schemas
│   ├── __init__.py
│   ├── dashboard.py
│   ├── terapeuta.py
│   ├── comparativo.py
│   ├── clinico.py
│   └── financeiro.py
├── routers/
│   ├── __init__.py
│   ├── auth.py                # Login + JWT
│   ├── dashboard.py           # GET /api/dashboard
│   ├── terapeutas.py          # GET /api/terapeutas, /api/terapeutas/{id}
│   ├── comparativo.py         # GET /api/comparativo?grupo_por=nucleo
│   ├── clinico.py             # GET /api/clinico/ors, /api/clinico/retencao
│   ├── financeiro.py          # GET /api/financeiro
│   ├── competencias.py        # GET /api/competencias/{terapeuta_id}
│   └── filtros.py             # GET /api/filtros (nucleos, abordagens, etc.)
├── services/                  # Business logic + queries
│   ├── __init__.py
│   ├── dashboard_service.py
│   ├── terapeuta_service.py
│   ├── comparativo_service.py
│   ├── clinico_service.py
│   ├── financeiro_service.py
│   └── competencia_service.py
├── auth/
│   ├── __init__.py
│   ├── jwt_handler.py
│   └── dependencies.py        # get_current_user dependency
└── requirements.txt
```

### 4.2 Endpoints principais

```
AUTH
  POST /api/auth/login          → { access_token, role }

DASHBOARD (visão geral)
  GET  /api/dashboard           → KPIs globais (total terapeutas ativos,
                                   total pacientes, consultas/mês,
                                   taxa realização, ORS médio global,
                                   receita mensal)

TERAPEUTAS
  GET  /api/terapeutas          → Lista com métricas resumidas
                                   Query params: ?nucleo=&abordagem=&decano=&ativo=
  GET  /api/terapeutas/{id}     → Deep dive individual (todas as métricas)
  GET  /api/terapeutas/{id}/timeline → Série temporal (consultas, ORS, receita/mês)

COMPARATIVO
  GET  /api/comparativo         → Dados agrupados para comparação
                                   Query params: ?grupo_por=nucleo|abordagem|decano|clinica|modalidade
                                   Response: [{ grupo, metricas: {...} }]

CLÍNICO
  GET  /api/clinico/ors         → Distribuição ORS (histograma, por dimensão)
                                   Query params: ?terapeuta_id=&nucleo=&periodo=
  GET  /api/clinico/retencao    → Dados de retenção e desfecho
  GET  /api/clinico/desfechos   → Alta vs desistência breakdown

COMPETÊNCIAS
  GET  /api/competencias/{id}   → 12 dimensões da seleção (radar chart data)
  GET  /api/competencias/ranking → Ranking por dimensão

FINANCEIRO
  GET  /api/financeiro          → Receita agregada, NFS status
                                   Query params: ?terapeuta_id=&periodo=

FILTROS (para dropdowns)
  GET  /api/filtros             → { nucleos, abordagens, decanos, clinicas, modalidades }
```

### 4.3 Autenticação

Login simples com JWT. Três roles:
- **coordenacao**: vê tudo, todos os terapeutas, todos os dados
- **decano**: vê apenas terapeutas do seu grupo (WHERE fk_decano = current_user.associado_id)
- **admin**: vê dashboard e financeiro, não vê competências individuais

Credenciais podem ser seed iniciais (hardcoded no .env) ou vinculadas à tabela auth_user existente.

### 4.4 Exemplo de service (dashboard_service.py)

```python
from sqlalchemy import select, func, case, extract
from sqlalchemy.ext.asyncio import AsyncSession
from models import Terapeuta, Consulta, Paciente, Avaliacao, Pagamento

async def get_dashboard_kpis(db: AsyncSession) -> dict:
    # Terapeutas ativos
    terapeutas_ativos = await db.scalar(
        select(func.count()).where(Terapeuta.is_active == True)
    )

    # Pacientes ativos
    pacientes_ativos = await db.scalar(
        select(func.count()).where(Paciente.is_active == True)
    )

    # Consultas este mês + taxa de realização
    consultas_mes = await db.execute(
        select(
            func.count().label('total'),
            func.count().filter(Consulta.is_realizado == True).label('realizadas')
        ).where(
            extract('month', Consulta.dat_consulta) == extract('month', func.current_date()),
            extract('year', Consulta.dat_consulta) == extract('year', func.current_date())
        )
    )
    row = consultas_mes.one()

    # ORS médio global
    ors_medio = await db.scalar(
        select(func.avg(Avaliacao.geral))
    )

    # Receita este mês
    receita_mes = await db.scalar(
        select(func.sum(Pagamento.vlr_pago)).where(
            extract('month', Pagamento.dat_pagamento) == extract('month', func.current_date()),
            extract('year', Pagamento.dat_pagamento) == extract('year', func.current_date())
        )
    )

    return {
        "terapeutas_ativos": terapeutas_ativos,
        "pacientes_ativos": pacientes_ativos,
        "consultas_mes": row.total,
        "taxa_realizacao": round(row.realizadas / max(row.total, 1) * 100, 1),
        "ors_medio_global": round(float(ors_medio or 0), 2),
        "receita_mes": float(receita_mes or 0),
    }
```

---

## 5. Arquitetura do frontend (React)

### 5.1 Estrutura de pastas

```
frontend/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── src/
│   ├── main.tsx
│   ├── App.tsx                 # Router + Layout
│   ├── api/
│   │   ├── client.ts           # Axios instance com JWT
│   │   ├── dashboard.ts
│   │   ├── terapeutas.ts
│   │   ├── comparativo.ts
│   │   ├── clinico.ts
│   │   ├── financeiro.ts
│   │   └── competencias.ts
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useDashboard.ts
│   │   ├── useTerapeutas.ts
│   │   └── useFiltros.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── PageContainer.tsx
│   │   ├── charts/
│   │   │   ├── RadarCompetencias.tsx    # Radar chart 12 dimensões
│   │   │   ├── BarComparativo.tsx       # Bar chart comparação entre grupos
│   │   │   ├── LineTimeline.tsx         # Line chart série temporal
│   │   │   ├── ORSDistribution.tsx      # Histograma ORS
│   │   │   ├── RetencaoFunnel.tsx       # Funil retenção
│   │   │   ├── HeatmapCalendario.tsx    # Heatmap consultas por dia
│   │   │   └── GaugeCapacidade.tsx      # Gauge utilização de capacidade
│   │   ├── cards/
│   │   │   ├── KPICard.tsx
│   │   │   ├── TerapeutaCard.tsx
│   │   │   └── AlertCard.tsx
│   │   ├── filters/
│   │   │   ├── FilterBar.tsx
│   │   │   ├── PeriodoSelector.tsx
│   │   │   └── GrupoSelector.tsx
│   │   └── ui/
│   │       ├── Badge.tsx
│   │       ├── Skeleton.tsx
│   │       └── EmptyState.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Terapeutas.tsx              # Lista + filtros
│   │   ├── TerapeutaDetalhe.tsx        # Deep dive individual
│   │   ├── Comparativo.tsx             # Comparação entre grupos
│   │   ├── ResultadosClinicos.tsx      # ORS + retenção
│   │   ├── Competencias.tsx            # Seleção + supervisão
│   │   └── Financeiro.tsx
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   └── FilterContext.tsx
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       ├── formatters.ts
│       └── colors.ts
```

### 5.2 Design system

**Paleta (herança Allos):**
- Primary: Teal `#0D9488` (ações, links, highlights positivos)
- Secondary: Burnt Orange `#D97706` (alertas, destaques)
- Background: `#FAFAF9` (light) / `#1C1917` (dark)
- Surface: `#FFFFFF` / `#292524`
- Text primary: `#1C1917` / `#FAFAF9`
- Text secondary: `#78716C` / `#A8A29E`
- Borda: `#E7E5E4` / `#44403C`
- Sucesso: `#059669`
- Perigo: `#DC2626`
- Aviso: `#D97706`

**Tipografia:**
- Headings: DM Sans (700, 600)
- Body: DM Sans (400, 500)
- Mono/dados: JetBrains Mono

**Componentes-chave:**
- Cards com `rounded-2xl shadow-sm border` — sem gradientes
- KPI cards: valor grande + label + sparkline miniatura
- Skeleton loading states para cada seção
- Transições suaves com Framer Motion (stagger nos cards)
- Sidebar colapsável com ícones Lucide

### 5.3 Páginas detalhadas

#### 5.3.1 Dashboard
Layout em grid 2x3 (desktop), stack (mobile).

**KPIs no topo (row de 4-6 cards):**
- Terapeutas ativos (com badge de variação vs mês anterior)
- Pacientes ativos
- Consultas este mês
- Taxa de realização (%)
- ORS médio global
- Receita mensal

**Gráficos abaixo:**
- Line chart: consultas realizadas/mês (últimos 12 meses)
- Bar chart: top 10 terapeutas por volume
- Donut: distribuição por núcleo
- Mini heatmap: consultas por dia da semana

#### 5.3.2 Lista de terapeutas
- Tabela com sorting por qualquer coluna
- Filtros: núcleo, abordagem, decano, ativo/inativo
- Colunas: nome, núcleo, abordagem, pacientes ativos, consultas/mês, taxa realização, ORS médio
- Click → TerapeutaDetalhe

#### 5.3.3 Terapeuta detalhe (deep dive)
Header com foto placeholder + nome + badges (núcleo, abordagem, decano).

**Tabs:**
1. **Visão geral:** KPIs pessoais + gauge de capacidade + sparklines
2. **Consultas:** Timeline de consultas, heatmap de frequência, % realização mensal
3. **Resultados clínicos:** ORS por dimensão (radar), evolução ORS ao longo do tempo, desfechos (pie alta vs desistência)
4. **Competências:** Radar chart 12 dimensões da seleção, comparação com média do grupo/geral
5. **Financeiro:** Receita/mês, ticket médio, status NFS

#### 5.3.4 Comparativo
Selector no topo: "Comparar por: [Núcleo | Abordagem | Decano | Clínica | Modalidade]"

**Visualizações:**
- Grouped bar chart: métrica selecionada por grupo
- Radar overlay: perfil de competências médio por grupo (sobrepostos)
- Tabela ranking: todos os grupos ordenados por métrica
- Box plot: distribuição de ORS por grupo

**Interação:** Click em um grupo → filtra para ver os terapeutas daquele grupo.

#### 5.3.5 Resultados clínicos
- Histograma de distribuição ORS (global + por dimensão)
- Trend line: ORS médio ao longo do tempo
- Funil de retenção: total pacientes → ativos → alta → desistência
- Tabela de motivos de cancelamento (treemap ou bar horizontal)
- Correlação ORS × número de sessões (scatter plot)

#### 5.3.6 Competências
- Ranking por cada uma das 12 dimensões
- Radar chart interativo com overlay (selecionar múltiplos terapeutas)
- Heatmap: terapeutas × dimensões (cor = score)
- Evolução temporal de competências (se houver múltiplas avaliações)

#### 5.3.7 Financeiro
- Receita total e por terapeuta
- Trend mensal
- Status NFS (pie: pendente, emitida, erro)
- Inadimplência estimada

---

## 6. Design visual — referências e diretrizes

### Estilo geral
- **Editorial-analítico**: limpo, tipografia forte, dados respirando
- **NÃO fazer**: dashboards genéricos tipo template admin. Nada de gradientes roxos ou cards com sombras pesadas.
- **Referência estética**: Linear.app (clareza), Vercel dashboard (minimalismo funcional), Stripe dashboard (dados com personalidade)
- **Dark mode obrigatório** desde o início (Tailwind `dark:` classes)

### Animações
- Page enter: fade + slide up (stagger entre cards)
- KPI cards: counter animation no número
- Charts: draw animation no Recharts (`isAnimationActive`)
- Hover em cards: lift sutil (`hover:-translate-y-0.5 hover:shadow-md`)
- Skeleton → conteúdo: crossfade

### Responsividade
- Desktop: sidebar + content grid
- Tablet: sidebar colapsada + 2 colunas
- Mobile: bottom nav + stack

---

## 7. Prompt para o Claude Code

> Cole este prompt no Claude Code para iniciar o desenvolvimento.

---

```
Você vai construir "Allos Analytics", uma plataforma de análise de dados clínicos para a Associação Allos — uma clínica-escola de psicologia em Belo Horizonte.

## Contexto
O banco de dados Hamilton (PostgreSQL no Neon) contém dados de ~76 terapeutas, ~490 pacientes, ~5.400 consultas, avaliações clínicas (ORS), competências (seleção com 12 dimensões), pagamentos e encerramentos. A plataforma serve coordenadores, decanos e equipe administrativa.

## Stack obrigatório
- Frontend: React 19 + Vite + TypeScript + Tailwind CSS + Recharts + Framer Motion
- Backend: FastAPI (Python 3.12) + SQLAlchemy async + Pydantic v2
- Banco: PostgreSQL (Neon, read-only)

## Conexão do banco
```python
DATABASE_URL = 'postgresql+asyncpg://hamiton_owner:npg_9d7LbBCKmPki@ep-soft-bread-a5rn2ris-pooler.us-east-2.aws.neon.tech/hamiton?sslmode=require'
```

## Regras invioláveis
1. **LGPD**: Nunca retornar nome de paciente na API. Todos os dados devem ser agregados. Terapeutas são identificados por nome apenas para usuários autenticados.
2. **READ-ONLY**: Apenas SELECT no banco. Zero INSERT/UPDATE/DELETE.
3. **Sem dados sensíveis no frontend**: Nenhum CPF, telefone ou endereço de paciente trafega.

## FASE 1 — Backend (FastAPI)

Crie o backend em `backend/` com a seguinte estrutura:

### Configuração
- `config.py`: Settings via pydantic-settings (DATABASE_URL, JWT_SECRET, CORS_ORIGINS)
- `database.py`: Async engine + sessionmaker com `create_async_engine`
- CORS habilitado para localhost:5173

### Models (SQLAlchemy)
Crie models que reflitam as tabelas existentes. As principais:

```python
# Tabelas com seus campos relevantes:
# terapeutas: pk_terapeuta, is_active, pacientes_max, fk_abordagem, fk_associado, fk_clinica, fk_decano, fk_modalidade, fk_nucleo
# consultas: pk_consulta, dat_consulta, is_realizado, is_primeira_consulta, is_cont, fk_paciente, fk_terapeuta
# avaliação (nome da tabela no banco tem acento): pk_avaliacao, individual, interpessoal, social, geral, qualidade_geral, continuar_terapeuta, continuar_allos, momento, dat_avaliacao, status, fk_paciente, fk_terapeuta
# altadesistencia: pk_alta_desistencia, dat_sessao, cancelador, motivo_cancel, alta_desistencia, fk_paciente, fk_terapeuta
# pagamento: pk_pagamento, vlr_pago, dat_pagamento, status_nfs, fk_paciente_id, fk_terapeuta_id
# selecao: pk_selecao, estagio_mudanca, estrutura, encerramento, acolhimento, seguranca_terapeuta, seguranca_metodo, aprofundar, hipoteses, interpretacao, frase_timing, corpo_setting, insight_potencia, fk_associado_avaliado, fk_terapeuta_avaliador
# supervisoes: pk_supervisao, clareza, etica, desenvolvimento, indicadores, nota_geral, fk_supervisor_id, fk_terapeuta_id
# pacientes: pk_paciente, is_active, vlr_sessao, status_atendimento, origem_paciente, tipo_pagamento, fk_terapeuta, fk_captacao
# associados: pk_associado, nome, email, faculdade, sexo, is_active
# match: pk_match, dat_consulta, tipo, fk_paciente, fk_terapeuta
# Lookup tables: abordagens, nucleos, clinicas, modalidades, captacoes
```

⚠️ A tabela de avaliação tem acento no nome: `avaliação`. No SQLAlchemy, use `__tablename__ = 'avaliação'`.

### Endpoints

1. **GET /api/filtros** — retorna listas para dropdowns (nucleos, abordagens, decanos, clinicas, modalidades)

2. **GET /api/dashboard** — KPIs globais:
   - terapeutas_ativos, pacientes_ativos
   - consultas_mes_atual, taxa_realizacao
   - ors_medio_global, receita_mes_atual
   - trends: array com {mes, consultas, receita} dos últimos 12 meses

3. **GET /api/terapeutas?nucleo=&abordagem=&decano=&ativo=** — Lista:
   - Para cada terapeuta: id, nome (via associados), nucleo, abordagem, decano_nome
   - Métricas resumidas: pacientes_ativos, consultas_total, consultas_realizadas, taxa_realizacao, ors_medio

4. **GET /api/terapeutas/{id}** — Deep dive:
   - Info básica + todas as métricas da seção 3 deste PRD
   - timeline: [{mes, consultas, realizadas, ors_medio, receita}]
   - competencias: {estagio_mudanca, estrutura, ..., insight_potencia} (médias)
   - desfechos: {altas, desistencias, motivos: [{motivo, count}]}

5. **GET /api/comparativo?grupo_por=nucleo|abordagem|decano|clinica|modalidade** — Comparação:
   - Para cada grupo: nome, n_terapeutas, metricas agregadas (mesmas da lista)
   - competencias_medias: 12 dimensões médias por grupo

6. **GET /api/clinico/ors?terapeuta_id=&nucleo=&periodo=** — ORS detalhado:
   - distribuicao: [{score, count}] por dimensão
   - evolucao: [{periodo, individual, interpessoal, social, geral}]
   - satisfacao: {continuar_terapeuta_pct, continuar_allos_pct, qualidade_media}

7. **GET /api/clinico/retencao** — Retenção:
   - funil: {total_pacientes, ativos, em_alta, desistencias}
   - motivos: [{motivo, count, pct}]
   - tempo_medio_tratamento_dias
   - por_grupo: [{grupo, taxa_retencao}]

8. **GET /api/competencias/{id}** — Competências individuais:
   - scores: 12 dimensões
   - media_geral: 12 dimensões (para comparação no radar)
   - historico: [{data, scores}] se houver múltiplas avaliações

9. **GET /api/financeiro?terapeuta_id=&periodo=** — Financeiro:
   - receita_total, receita_mes_atual, ticket_medio
   - trend: [{mes, receita, n_pagamentos}]
   - nfs_status: [{status, count}]

### Auth simples
- POST /api/auth/login (username + password → JWT)
- Dependency get_current_user que valida JWT
- Roles: coordenacao (vê tudo), decano (filtra por fk_decano), admin (sem competências individuais)
- Seed 3 usuários no startup se não existirem (via tabela auth_user ou .env)

## FASE 2 — Frontend (React)

Crie o frontend em `frontend/` com Vite + React + TypeScript + Tailwind.

### Design system
- Paleta: Teal (#0D9488) primary, Burnt Orange (#D97706) accent, Stone grays
- Font: DM Sans (import do Google Fonts)
- Cards: rounded-2xl, border stone-200 dark:border-stone-700, bg-white dark:bg-stone-900
- Dark mode com classe `dark` no html (toggle no header)
- Animações: Framer Motion para page transitions e stagger
- Charts: Recharts com cores consistentes da paleta

### Sidebar
- Logo "Allos Analytics" ou "Lupa"
- Links: Dashboard, Terapeutas, Comparativo, Resultados Clínicos, Competências, Financeiro
- Ícones Lucide React
- Colapsável em desktop, drawer em mobile

### Páginas

**Dashboard:**
- Row de 6 KPI cards no topo com sparklines
- 2 gráficos maiores abaixo: line chart consultas/mês + bar chart top terapeutas
- Mini donut distribuição por núcleo

**Terapeutas (lista):**
- FilterBar no topo: dropdowns para núcleo, abordagem, decano, switch ativo/inativo
- Tabela com sorting: nome, núcleo, abordagem, pacientes, consultas, taxa realização, ORS
- Click em row → TerapeutaDetalhe

**TerapeutaDetalhe:**
- Header: nome, badges (núcleo, abordagem, modalidade), gauge capacidade
- Tabs: Visão geral | Consultas | Resultados | Competências | Financeiro
- Visão geral: KPIs + sparklines
- Consultas: line chart mensal + heatmap semanal
- Resultados: radar ORS + evolução + desfechos
- Competências: radar 12 dims com overlay da média geral
- Financeiro: receita mensal + status NFS

**Comparativo:**
- Selector no topo: "Agrupar por: [Núcleo | Abordagem | Decano | ...]"
- Grouped bar chart: seletor de métrica
- Radar overlay: competências médias por grupo
- Tabela ranking

**Resultados clínicos:**
- Histograma ORS + violin/box plot por grupo
- Trend ORS temporal
- Funil retenção (visualização tipo funnel)
- Scatter: ORS × n_sessões

**Competências:**
- Heatmap: terapeutas × 12 dimensões
- Radar interativo: selecionar múltiplos para overlay
- Rankings por dimensão

**Financeiro:**
- Receita mensal (area chart)
- Breakdown por terapeuta (horizontal bar)
- NFS status (donut)

### Qualidade de código
- TypeScript strict
- Custom hooks para cada endpoint
- Loading states com Skeleton
- Error boundaries
- Responsive (mobile-first)

## Instruções de execução

Comece pelo backend:
1. Crie o projeto FastAPI com todas as dependências
2. Teste a conexão com o banco
3. Implemente os models refletindo o schema real
4. Implemente endpoints um por um, testando cada
5. Depois passe para o frontend

Para o frontend:
1. Scaffold com `npm create vite@latest frontend -- --template react-ts`
2. Configure Tailwind + DM Sans + dark mode
3. Implemente o layout (sidebar + pages)
4. Conecte com a API
5. Implemente página por página

## Importante
- Rode `backend/` com `uvicorn main:app --reload --port 8000`
- Rode `frontend/` com `npm run dev` (porta 5173)
- O banco é read-only, não tente criar tabelas
- A tabela `avaliação` tem acento — cuidado com encoding
- Campos como `vlr_pago` e `vlr_sessao` são `numeric` (Decimal no Python)
```

---

## 8. Roadmap de implementação

### Sprint 1 (Backend core)
- [ ] Setup FastAPI + conexão banco
- [ ] Models SQLAlchemy (todas as tabelas)
- [ ] Endpoints: `/filtros`, `/dashboard`, `/terapeutas`
- [ ] Auth básica com JWT

### Sprint 2 (Backend analytics)
- [ ] Endpoints: `/terapeutas/{id}`, `/comparativo`
- [ ] Endpoints: `/clinico/ors`, `/clinico/retencao`
- [ ] Endpoints: `/competencias/{id}`, `/financeiro`

### Sprint 3 (Frontend base)
- [ ] Scaffold + design system + layout
- [ ] Dashboard page + API connection
- [ ] Terapeutas lista + filtros

### Sprint 4 (Frontend analytics)
- [ ] TerapeutaDetalhe (todas as tabs)
- [ ] Comparativo (grouped charts + radar)
- [ ] Resultados clínicos (ORS + retenção)

### Sprint 5 (Polish)
- [ ] Competências (heatmap + radar interativo)
- [ ] Financeiro
- [ ] Dark mode, responsividade, animações
- [ ] Deploy (Railway + GitHub Pages)

---

## 9. Notas técnicas

### Tratamento da tabela com acento
```python
class Avaliacao(Base):
    __tablename__ = 'avaliação'  # Acento no nome real da tabela
    pk_avaliacao = Column(Integer, primary_key=True)
    # ...
```

### Decimal handling
```python
# vlr_pago e vlr_sessao são numeric no Postgres
# No Pydantic, converter para float:
class PagamentoSchema(BaseModel):
    vlr_pago: float | None

    @field_validator('vlr_pago', mode='before')
    def decimal_to_float(cls, v):
        return float(v) if v is not None else None
```

### Performance
- Usar `select()` com joins explícitos em vez de lazy loading
- Para o dashboard, considerar cache simples (TTL 5min) com `cachetools`
- Índices do banco já existem (7 na tabela pacientes, 4 em consultas)

### CORS
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://seu-dominio.github.io"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```
