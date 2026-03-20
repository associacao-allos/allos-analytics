# Fase 2 — Backend: Endpoints Analíticos

Continuando o backend. Leia `docs/DATABASE.md` e `docs/SPEC.md` para schemas de response.

## Endpoints para implementar

### 1. GET /api/terapeutas/{id} — Deep dive individual
Retorna todas as métricas de um terapeuta:
- Info básica (nome via associados, nucleo, abordagem, decano, modalidade)
- KPIs: pacientes_ativos, capacidade_pct, consultas, taxa_realizacao, ORS médio, receita
- Timeline: array com {mes, consultas, realizadas, ors_medio, receita} últimos 12 meses
- Competências: médias das 12 dimensões da tabela selecao (WHERE fk_associado_avaliado = associado do terapeuta)
- Desfechos: altas, desistências, motivos
- ORS por dimensão: individual, interpessoal, social, geral

### 2. GET /api/comparativo?grupo_por=nucleo|abordagem|decano|clinica|modalidade
Para cada grupo, agregar:
- n_terapeutas, métricas médias (pacientes, taxa_realizacao, ORS, receita)
- competencias_medias: 12 dimensões

### 3. GET /api/clinico/ors + GET /api/clinico/retencao
ORS: distribuição por dimensão + evolução temporal + satisfação
Retenção: funil (total→ativos→altas→desistências) + motivos + tempo médio

### 4. GET /api/competencias/{terapeuta_id}
Scores individuais + média geral + histórico

### 5. GET /api/financeiro
Receita agregada + trend + NFS status

### 6. Auth (POST /api/auth/login)
JWT simples. 3 roles: coordenacao, decano, admin.
Seed de credenciais via .env.

Teste cada endpoint. Commit frequente.
