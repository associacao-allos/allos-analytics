# Fase 4 — Frontend: Páginas Analíticas

## 1. Terapeutas (lista)
- FilterBar com dropdowns (dados de GET /api/filtros)
- Tabela sortável: nome, núcleo, abordagem, pacientes, consultas, taxa, ORS
- Search por nome
- Click → navega para detalhe

## 2. TerapeutaDetalhe
- Header: nome + badges (núcleo, abordagem, modalidade) + gauge capacidade
- 5 tabs com AnimatePresence:
  - Visão geral: KPI cards + sparklines
  - Consultas: AreaChart mensal + heatmap dia da semana
  - Resultados: RadarChart ORS (4 dims) + line evolução + pie desfechos
  - Competências: RadarChart 12 dims (terapeuta teal + média geral gray dashed)
  - Financeiro: AreaChart receita + donut NFS

## 3. Comparativo
- Chips seletor: Núcleo / Abordagem / Decano / Clínica / Modalidade
- Dropdown seletor de métrica
- BarChart agrupado
- RadarChart overlay (todas as linhas sobrepostas)
- Tabela ranking

## 4. Resultados clínicos
- Histogramas ORS (4 mini charts por dimensão)
- LineChart evolução (4 linhas)
- Funil retenção (barras horizontais decrescentes)
- 3 KPI cards satisfação

Ver `docs/SPEC.md` e `docs/DESIGN.md` para detalhes.
