# Fase 5 — Frontend: Competências, Financeiro e Polish

## 1. Competências
- Heatmap: terapeutas × 12 dimensões (cor proporcional ao score)
- RadarChart interativo: multi-select de terapeutas para overlay
- Rankings: 12 mini-rankings (top 5 por dimensão)

## 2. Financeiro
- AreaChart receita mensal
- Horizontal BarChart top terapeutas por receita
- DonutChart status NFS
- KPIs: receita total, média, ticket médio

## 3. Polish geral
- Dark mode testado em todas as páginas
- Responsividade: sidebar → bottom nav em mobile, grids adaptam
- Empty states com mensagem amigável
- Error boundaries com retry
- Animações Framer Motion: page enter, card stagger, chart draw
- Loading: Skeleton em toda seção data-driven
- Performance: React.lazy nas páginas, memo nos charts

## 4. Deploy
- Backend: Railway (ou Render) — variáveis de ambiente
- Frontend: GitHub Pages — ajustar base no vite.config.ts
- CORS: atualizar allow_origins com domínio de produção
