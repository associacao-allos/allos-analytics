# Schema do banco Hamilton

> Fonte: `database_structure.txt` extraído em 2026-03-05

## Tabelas principais

### terapeutas (76 rows, 160 kB)
```
pk_terapeuta          INT PK
is_active             BOOL
pacientes_max         INT (nullable)
observacao            TEXT
link_agenda           VARCHAR(255)
fk_abordagem          INT → abordagens.pk_abordagem
fk_associado          INT → associados.pk_associado
fk_clinica            INT → clinicas.pk_clinica
fk_decano             INT → associados.pk_associado  ← aponta para associados, não terapeutas!
fk_modalidade         INT → modalidades.pk_modalidade
fk_nucleo             INT → nucleos.pk_nucleo
created_at, updated_at TIMESTAMPTZ
```

### associados (82 rows, 160 kB) — dados pessoais dos terapeutas
```
pk_associado          INT PK
nome                  VARCHAR(255)
email                 VARCHAR(254)
faculdade             VARCHAR(255)
telefone              VARCHAR(20)
contato_apoio         VARCHAR(20)
dat_nascimento        DATE
sexo                  VARCHAR(1)
cpf                   VARCHAR(14)  ← NUNCA expor na API
endereco              VARCHAR(100)
is_active             BOOL
observacao            TEXT
usuario_id            INT → auth_user.id (nullable)
created_at, updated_at TIMESTAMPTZ
```

### consultas (5.429 rows, 2.176 kB) — MAIOR TABELA
```
pk_consulta           INT PK
dat_consulta          DATE
is_realizado          BOOL (nullable)
is_primeira_consulta  BOOL (nullable)
is_cont               BOOL
observacao            TEXT
fk_paciente           INT → pacientes.pk_paciente
fk_terapeuta          INT → terapeutas.pk_terapeuta
created_at, updated_at TIMESTAMPTZ
```

### avaliação (176 rows, 152 kB) — ⚠️ NOME COM ACENTO
```
pk_avaliacao          INT PK
individual            INT (nullable, score 1-10)
interpessoal          INT (nullable, score 1-10)
social                INT (nullable, score 1-10)
geral                 INT (nullable, score 1-10)
qualidade_geral       INT (nullable)
continuar_terapeuta   BOOL
continuar_allos       BOOL
momento               VARCHAR(100)  (ex: "1ª avaliação", "alta")
dat_avaliacao         DATE
status                VARCHAR(20)
observacao            TEXT
fk_paciente           INT → pacientes.pk_paciente
fk_terapeuta          INT → terapeutas.pk_terapeuta
fk_consulta_id        INT → consultas.pk_consulta (nullable)
fk_altadesistencia_id INT → altadesistencia.pk_alta_desistencia (nullable)
created_at, updated_at TIMESTAMPTZ
```

### altadesistencia (228 rows, 192 kB)
```
pk_alta_desistencia   INT PK
dat_sessao            DATE
cancelador            VARCHAR(50)  (quem cancelou)
motivo_cancel         TEXT
momento               VARCHAR(255)
alta_desistencia      VARCHAR(50)  (valores: "alta" ou "desistência")
fk_paciente           INT → pacientes.pk_paciente
fk_terapeuta          INT → terapeutas.pk_terapeuta
created_at, updated_at TIMESTAMPTZ
```

### pagamento (1.110 rows, 392 kB)
```
pk_pagamento          INT PK
vlr_pago              NUMERIC (nullable) ← converter p/ float
dat_pagamento         DATE
nome                  VARCHAR(255)
id_nfs                VARCHAR(255)
motivo_erro_nfs       TEXT
status_nfs            VARCHAR(20)
observacao            TEXT
fk_paciente_id        INT → pacientes.pk_paciente
fk_terapeuta_id       INT → terapeutas.pk_terapeuta
created_at, updated_at TIMESTAMPTZ
```

### selecao (227 rows, 176 kB) — competências clínicas, 12 dimensões
```
pk_selecao            INT PK
estagio_mudanca       INT
estrutura             INT
encerramento          INT
acolhimento           INT
seguranca_terapeuta   INT
seguranca_metodo      INT
aprofundar            INT
hipoteses             INT
interpretacao         INT
frase_timing          INT
corpo_setting         INT
insight_potencia      INT
observacao            TEXT
nome                  VARCHAR(255)
fk_associado_avaliado     INT → associados.pk_associado (nullable)
fk_terapeuta_avaliador    INT → terapeutas.pk_terapeuta
created_at, updated_at    TIMESTAMPTZ
```

### supervisoes (8 rows, 64 kB)
```
pk_supervisao         INT PK
clareza               INT
etica                 INT
desenvolvimento       INT
indicadores           INT
nota_geral            SMALLINT
observacao            TEXT
fk_supervisor_id      INT → associados.pk_associado
fk_terapeuta_id       INT → terapeutas.pk_terapeuta
created_at, updated_at TIMESTAMPTZ
```

### pacientes (490 rows, 1.064 kB)
```
pk_paciente           INT PK
nome                  VARCHAR(255) ← NUNCA expor na API
email                 VARCHAR(254) ← NUNCA expor
telefone              VARCHAR(20)  ← NUNCA expor
contato_apoio         VARCHAR(20)
dat_nascimento        DATE
vlr_sessao            NUMERIC ← converter p/ float
is_active             BOOL
observacao            TEXT
status_atendimento    VARCHAR(20)
origem_paciente       VARCHAR(20)
tipo_pagamento        VARCHAR(10)
dia_semana_padrao     INT (nullable)
hora_padrao           TIME (nullable)
bairro, cep, cidade, complemento, cpf, endereco, numero, uf ← NUNCA expor
fk_terapeuta          INT → terapeutas.pk_terapeuta
fk_captacao           INT → captacoes.pk_captacao
fk_clinica            INT → clinicas.pk_clinica
fk_modalidade         INT → modalidades.pk_modalidade
created_at, updated_at TIMESTAMPTZ
```

### match (96 rows, 64 kB)
```
pk_match              INT PK
dat_consulta          DATE
tipo                  VARCHAR
fk_paciente           INT → pacientes.pk_paciente
fk_terapeuta          INT → terapeutas.pk_terapeuta
created_at, updated_at TIMESTAMPTZ
```

## Lookup tables

### abordagens (1 row)
`pk_abordagem INT PK, abordagem VARCHAR(255)`

### nucleos (3 rows)
`pk_nucleo INT PK, nucleo VARCHAR(30)`

### clinicas (0 rows)
`pk_clinica INT PK, clinica VARCHAR(10)`

### modalidades (0 rows)
`pk_modalidade INT PK, modalidade VARCHAR(10)`

### captacoes (14 rows)
`pk_captacao INT PK, nome VARCHAR(255), is_active BOOL`

### principais_horariodisponivel (79 rows)
`id BIGINT PK, dia_semana INT, hora_inicio TIME, hora_fim TIME, fk_terapeuta_id INT → terapeutas`

## Relacionamentos-chave
```
terapeutas.fk_associado → associados (dados pessoais do terapeuta)
terapeutas.fk_decano → associados (supervisor/decano)
consultas → pacientes + terapeutas
avaliação → pacientes + terapeutas + consultas + altadesistencia
pagamento → pacientes + terapeutas
selecao.fk_associado_avaliado → associados (quem foi avaliado)
selecao.fk_terapeuta_avaliador → terapeutas (quem avaliou)
supervisoes → associados (supervisor) + terapeutas (supervisionado)
```
