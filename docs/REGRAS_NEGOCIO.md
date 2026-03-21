# Regras de negócio — Allos Analytics

Documentação de todas as métricas, cálculos e regras de negócio implementadas na plataforma.

---

## Definições base

### Paciente ativo
Paciente cujo `fk_terapeuta` aponta para um terapeuta **ativo** (`is_active = true`) e diferente de "Sem Terapeuta" (`pk_terapeuta = 73`).

- **Implementação:** `paciente_ativo_filter()` em `services/_helpers.py`
- **Constante:** `SEM_TERAPEUTA_ID = 73`
- O campo `pacientes.is_active` NÃO é usado sozinho — a regra depende do terapeuta vinculado

### Captações ignoradas no financeiro
Pacientes com `fk_captacao IN (13, 46)` são da Prefeitura (Bela Vista de Minas e Materlândia). Esses pacientes **não entram** nos cálculos de:
- % pagamento no mês
- Pacientes consolidados
- % consolidados

Esses pacientes **continuam contando** em todas as outras métricas (pacientes ativos, consultas, ORS, fluxo).

- **Implementação:** `paciente_pagamento_filter()` em `services/_helpers.py`
- **Constante:** `CAPTACOES_IGNORAR_PAGAMENTO = [13, 46]`

### Mês atual parcial
O mês corrente sempre tem dados incompletos até o último dia. Métricas que mostram o mês atual devem indicar "(parcial)".

### Reencaminhamento
Pacientes com `origem_paciente = "REENCAMINHADO"` são excluídos do cálculo de tempo até 1ª sessão (já vieram de outro terapeuta).

- **Constante:** `ORIGEM_REENCAMINHAMENTO = "REENCAMINHADO"`

---

## Métricas

### 1. Pacientes ativos

| Campo | Valor |
|-------|-------|
| **Definição** | Total de pacientes vinculados a terapeutas ativos |
| **Fórmula** | `COUNT(pacientes) WHERE fk_terapeuta != 73 AND terapeuta.is_active = true` |
| **Filtros** | Exclui "Sem Terapeuta" (pk=73) e terapeutas inativos |
| **Onde aparece** | Dashboard, lista de terapeutas, detalhe do terapeuta, comparativo |
| **Implementação** | `paciente_ativo_filter()` em `_helpers.py` |

---

### 2. Consultas por paciente/mês (Cons./pac./mês)

| Campo | Valor |
|-------|-------|
| **Definição** | Produtividade: quantas consultas realizadas por paciente ativo em cada mês |
| **Fórmula** | `COUNT(consultas WHERE is_realizado = true AND mês = alvo) / COUNT(pacientes ativos)` |
| **Período** | Sempre mostra 3 meses: mês atual (parcial) + mês anterior + 2 meses atrás |
| **Filtros** | Apenas consultas realizadas (`is_realizado = true`) |
| **Observações** | Terapeutas frequentemente registram sessões no início do mês seguinte, então o mês atual isolado é enganoso. O mês anterior é a referência principal. |
| **Onde aparece** | Dashboard, lista de terapeutas, detalhe do terapeuta, comparativo |
| **Implementação** | `dashboard_service.py`, `terapeuta_service.py`, `terapeuta_detalhe_service.py`, `comparativo_service.py` |

---

### 3. Delta ORS (variação ORS)

| Campo | Valor |
|-------|-------|
| **Definição** | Variação média do ORS entre primeira e última avaliação de cada paciente |
| **Fórmula** | Para cada par (paciente, terapeuta): `última_avaliação.geral - primeira_avaliação.geral`. Métrica = `AVG(delta)` |
| **Filtros** | Apenas pacientes com 2+ avaliações (exclui quem tem apenas 1). `geral IS NOT NULL` e `dat_avaliacao IS NOT NULL` |
| **Observações** | A métrica principal é a variação, não o score absoluto. Delta positivo = melhoria clínica. Usa `row_number()` para identificar primeira e última avaliação por data. |
| **Onde aparece** | Dashboard (global), lista de terapeutas (por terapeuta), detalhe, comparativo |
| **Implementação** | `delta_ors_subquery()` em `_helpers.py` |

---

### 4. ORS médio absoluto

| Campo | Valor |
|-------|-------|
| **Definição** | Média geral de todas as avaliações ORS |
| **Fórmula** | `AVG(avaliação.geral)` |
| **Filtros** | Opcional por terapeuta ou núcleo |
| **Observações** | Métrica complementar ao Delta ORS. Mostra o nível absoluto, não a evolução. |
| **Onde aparece** | Dashboard, detalhe do terapeuta, página de resultados |
| **Implementação** | `dashboard_service.py`, `terapeuta_detalhe_service.py`, `clinico_service.py` |

---

### 5. % Pagamento no mês

| Campo | Valor |
|-------|-------|
| **Definição** | Percentual de pacientes ativos que efetuaram pagamento no mês corrente |
| **Fórmula** | `COUNT(DISTINCT pacientes com pagamento no mês, excl. captação 13/46) / COUNT(pacientes ativos excl. captação 13/46) × 100` |
| **Filtros** | Exclui pacientes com `fk_captacao IN (13, 46)` (Prefeitura) do numerador E do denominador |
| **Observações** | "Pagamento no mês" = ter qualquer registro na tabela `pagamento` com `dat_pagamento` no mês, independente de `status_nfs` ou `vlr_pago`. Também calcula `pacientes_nao_pagaram = denominador - pagaram`. |
| **Onde aparece** | Dashboard, lista de terapeutas, detalhe do terapeuta |
| **Implementação** | `dashboard_service.py`, `terapeuta_service.py`, `terapeuta_detalhe_service.py` |

---

### 6. Pacientes consolidados

| Campo | Valor |
|-------|-------|
| **Definição** | Pacientes ativos com pagamentos em 2 ou mais meses distintos |
| **Fórmula** | `COUNT(pacientes ativos excl. captação 13/46 WHERE COUNT(DISTINCT DATE_TRUNC('month', dat_pagamento)) >= 2)` |
| **Filtros** | Paciente deve ser ativo (`paciente_ativo_filter()`). Exclui captações da Prefeitura (`paciente_pagamento_filter()`). |
| **% Consolidados** | `pacientes_consolidados / pacientes_ativos_excl_prefeitura × 100` |
| **Observações** | Mede fidelização financeira. Um paciente que pagou em janeiro e março conta como consolidado, mesmo que não tenha pagado em fevereiro. |
| **Onde aparece** | Dashboard, lista de terapeutas, detalhe do terapeuta |
| **Implementação** | `dashboard_service.py`, `terapeuta_service.py`, `terapeuta_detalhe_service.py` |

---

### 7. Fluxo de pacientes

| Campo | Valor |
|-------|-------|
| **Definição** | Entradas, altas e desistências de pacientes por mês |
| **Fórmula** | **Entradas:** `COUNT(pacientes WHERE created_at no mês AND fk_terapeuta != 73)` |
|  | **Altas:** `COUNT(alta_desistencia WHERE alta_desistencia = 'alta' AND dat_sessao no mês)` |
|  | **Desistências:** `COUNT(alta_desistencia WHERE alta_desistencia = 'desistencia' AND dat_sessao no mês)` |
|  | **Saldo:** `entradas - altas - desistências` |
| **Período** | Últimos 3 meses (atual parcial + 2 anteriores) |
| **Filtros** | Entradas excluem pacientes atribuídos a "Sem Terapeuta" |
| **Onde aparece** | Dashboard, detalhe do terapeuta |
| **Implementação** | `dashboard_service.py`, `terapeuta_detalhe_service.py` |

---

### 8. Tempo até 1ª sessão

| Campo | Valor |
|-------|-------|
| **Definição** | Média de dias entre o cadastro do paciente e sua primeira consulta realizada |
| **Fórmula** | `AVG(MIN(consulta.dat_consulta WHERE is_realizado = true) - paciente.created_at)` em dias |
| **Filtros** | Apenas pacientes cadastrados nos últimos 3 meses. Exclui pacientes com `origem_paciente = 'REENCAMINHADO'` (reencaminhamentos). |
| **Observações** | No PostgreSQL, `date - date` retorna inteiro (dias). Quanto menor o valor, melhor o tempo de resposta. |
| **Onde aparece** | Dashboard, detalhe do terapeuta |
| **Implementação** | `dashboard_service.py`, `terapeuta_detalhe_service.py` |

---

### 9. Receita

| Campo | Valor |
|-------|-------|
| **Receita total** | `SUM(pagamento.vlr_pago)` — todos os pagamentos registrados |
| **Receita mês atual** | `SUM(pagamento.vlr_pago WHERE dat_pagamento no mês corrente)` |
| **Tipo do campo** | `vlr_pago` é `NUMERIC` no PostgreSQL — sempre converter para `float` no retorno |
| **Onde aparece** | Dashboard (tendência 12 meses), detalhe do terapeuta, página financeiro, comparativo |
| **Implementação** | `dashboard_service.py`, `financeiro_service.py`, `terapeuta_detalhe_service.py`, `comparativo_service.py` |

---

### 10. Ticket médio

| Campo | Valor |
|-------|-------|
| **Definição** | Valor médio por pagamento |
| **Fórmula** | `AVG(pagamento.vlr_pago) WHERE vlr_pago IS NOT NULL AND vlr_pago > 0` |
| **Filtros** | Exclui pagamentos com valor zero ou nulo |
| **Onde aparece** | Página financeiro |
| **Implementação** | `financeiro_service.py` |

---

### 11. Taxa de realização

| Campo | Valor |
|-------|-------|
| **Definição** | Percentual de consultas agendadas que foram efetivamente realizadas |
| **Fórmula** | `COUNT(consultas WHERE is_realizado = true) / COUNT(total consultas) × 100` |
| **Observações** | Métrica isolada pode ser enganosa — um terapeuta com poucas consultas agendadas pode ter 100% de realização. Deve ser lida em conjunto com Cons./pac./mês. |
| **Onde aparece** | Detalhe do terapeuta |
| **Implementação** | `terapeuta_detalhe_service.py` |

---

### 12. Capacidade

| Campo | Valor |
|-------|-------|
| **Definição** | Percentual de ocupação do terapeuta |
| **Fórmula** | `pacientes_ativos / pacientes_max × 100` |
| **Filtros** | Só calculada se `pacientes_max IS NOT NULL AND pacientes_max > 0` |
| **Onde aparece** | Detalhe do terapeuta (gauge circular) |
| **Implementação** | `terapeuta_detalhe_service.py` |

---

### 13. Satisfação (3 submétricas)

| Submétrica | Fórmula |
|------------|---------|
| **Quer continuar c/ terapeuta** | `AVG(CASE WHEN continuar_terapeuta = true THEN 1 ELSE 0 END) × 100` |
| **Quer continuar na Allos** | `AVG(CASE WHEN continuar_allos = true THEN 1 ELSE 0 END) × 100` |
| **Qualidade média** | `AVG(avaliação.qualidade_geral)` |

- **Filtros:** Opcional por terapeuta ou núcleo
- **Onde aparece:** Página de resultados
- **Implementação:** `clinico_service.py`

---

### 14. Retenção

| Campo | Valor |
|-------|-------|
| **Definição** | Taxa de retenção de pacientes |
| **Fórmula global** | `COUNT(pacientes ativos) / COUNT(total pacientes) × 100` |
| **Por núcleo** | `COUNT(pacientes com fk_terapeuta != 73 no núcleo) / COUNT(total pacientes no núcleo) × 100` |
| **Altas** | `COUNT(alta_desistencia WHERE alta_desistencia = 'alta')` |
| **Desistências** | `COUNT(alta_desistencia WHERE alta_desistencia = 'desistencia')` |
| **Motivos** | `GROUP BY motivo_cancel, COUNT(*), percentual sobre total` |
| **Onde aparece** | Página de resultados (funil de retenção) |
| **Implementação** | `clinico_service.py` |

---

### 15. Tempo médio de tratamento

| Campo | Valor |
|-------|-------|
| **Definição** | Duração média do tratamento de pacientes que tiveram alta ou desistiram |
| **Fórmula** | `AVG(EXTRACT(epoch, alta_desistencia.dat_sessao - paciente.created_at) / 86400)` em dias |
| **Filtros** | Apenas registros com `dat_sessao IS NOT NULL` e `created_at IS NOT NULL` |
| **Onde aparece** | Página de resultados |
| **Implementação** | `clinico_service.py` |

---

### 16. Comparativo por grupo

Agrupa as métricas base por dimensão organizacional. Grupos disponíveis: **núcleo, abordagem, decano, clínica, modalidade**.

| Métrica por grupo | Fórmula |
|--------------------|---------|
| **N terapeutas** | `COUNT(terapeutas)` no grupo |
| **Pacientes ativos (média)** | `SUM(pacientes ativos no grupo) / COUNT(terapeutas)` |
| **Cons./pac./mês (média)** | `SUM(consultas realizadas mês atual) / SUM(pacientes ativos)` |
| **Delta ORS médio** | `AVG(delta_ors_medio)` dos terapeutas no grupo |
| **Receita média** | `SUM(receita total) / COUNT(terapeutas)` |

- **Observação:** Para decano, o join usa `terapeutas.fk_decano → associados.pk_associado` (não a tabela terapeutas).
- **Onde aparece:** Página comparativo (gráfico de barras + ranking)
- **Implementação:** `comparativo_service.py`

---

## Tendências (trends)

Dashboard e detalhe do terapeuta mostram tendências dos últimos 12 meses:
- **Consultas por mês:** `COUNT(*) GROUP BY DATE_TRUNC('month', dat_consulta)`
- **Receita por mês:** `SUM(vlr_pago) GROUP BY DATE_TRUNC('month', dat_pagamento)`
- **ORS médio por mês:** `AVG(geral) GROUP BY DATE_TRUNC('month', dat_avaliacao)` (só no detalhe)

Formato de período: `YYYY-MM` via `TO_CHAR(DATE_TRUNC('month', col), 'YYYY-MM')`.

---

## Constantes do sistema

| Constante | Valor | Descrição |
|-----------|-------|-----------|
| `SEM_TERAPEUTA_ID` | 73 | PK do terapeuta placeholder "Sem Terapeuta" |
| `CAPTACOES_IGNORAR_PAGAMENTO` | [13, 46] | Captações da Prefeitura, excluídas de métricas financeiras |
| `ORIGEM_REENCAMINHAMENTO` | "REENCAMINHADO" | Origem de paciente excluída do tempo até 1ª sessão |

---

## Gotchas conhecidos

- Tabela `avaliação` tem acento no `__tablename__`
- `vlr_pago` e `vlr_sessao` são `NUMERIC` — converter para `float`
- Algumas lookup tables têm 0 rows (`clinicas`, `modalidades`) — tratar `None`
- `fk_decano` aponta para `associados`, não para `terapeutas`
- Dashboard usa cache com TTL 5 minutos (`cachetools`)
- Tabelas `selecao` e `supervisoes` NÃO são usadas (funcionalidade de Competências foi removida)
