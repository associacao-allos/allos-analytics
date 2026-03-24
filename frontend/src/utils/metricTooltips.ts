export const METRIC_TOOLTIPS: Record<string, string> = {
  // KPI Cards — Dashboard e Detalhe
  pacientes_ativos:
    "Pacientes vinculados a terapeutas ativos, excluindo 'Sem Terapeuta' e terapeutas inativos.",
  cons_pac_mes:
    'Consultas realizadas no mês ÷ pacientes ativos. Mês atual é parcial — referência principal é o mês anterior.',
  delta_ors:
    'Variação média do ORS (última avaliação − primeira) por paciente. Apenas pacientes com 2+ avaliações. Positivo = melhoria.',
  pct_pagamento:
    '% de pacientes ativos (excl. Prefeitura) com registro de pagamento. Mostra 3 meses — mês atual é parcial, referência principal é o mês anterior.',
  consolidados:
    'Pacientes ativos (excl. Prefeitura) com pagamentos em 2 ou mais meses distintos.',
  tempo_primeira_sessao:
    'Média de dias entre cadastro e primeira consulta realizada (últimos 3 meses, excl. reencaminhados).',
  fluxo_pacientes:
    'Entradas (novos cadastros), altas e desistências por mês. Saldo = entradas − altas − desistências.',

  // KPI Cards — Financeiro
  receita_total: 'Soma de todos os pagamentos registrados (vlr_pago).',
  receita_mes: 'Soma dos pagamentos do mês atual. Mês corrente é parcial.',
  ticket_medio:
    'Valor médio por pagamento (apenas pagamentos com valor > R$ 0).',
  pagamentos_total:
    'Quantidade total de registros de pagamento nos últimos 12 meses.',

  // KPI Cards — Detalhe terapeuta
  consultas_total:
    'Total de consultas (agendadas + realizadas) do terapeuta.',

  // KPI Cards — Resultados / Satisfação
  continuar_terapeuta:
    '% de avaliações em que o paciente indicou querer continuar com o terapeuta.',
  continuar_allos:
    '% de avaliações em que o paciente indicou querer continuar na Allos.',
  qualidade_media:
    'Nota média de qualidade geral atribuída pelos pacientes nas avaliações.',

  // Colunas de tabela — Terapeutas
  col_pacientes:
    'Número de pacientes ativos atribuídos ao terapeuta.',
  col_grupo: 'Agrupamento selecionado (núcleo, abordagem, decano, etc.).',
  col_n: 'Número de terapeutas no grupo.',

  // Supervisão
  sup_alertas:
    'Pacientes com inadimplência ≥ 3 meses ou variação ORS negativa.',
}
