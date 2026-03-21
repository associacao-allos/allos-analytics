import { Heart, ThumbsUp, Building2 } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { OrsHistogram } from '../components/charts/OrsHistogram'
import { OrsEvolutionChart } from '../components/charts/OrsEvolutionChart'
import { RetentionFunnel } from '../components/charts/RetentionFunnel'
import { useOrs } from '../hooks/useOrs'
import { useRetencao } from '../hooks/useRetencao'
import { formatPercent } from '../utils/formatters'
import { CHART_COLORS } from '../utils/colors'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'

const dimensionColors: Record<string, string> = {
  individual: CHART_COLORS.primary,
  interpessoal: CHART_COLORS.secondary,
  social: CHART_COLORS.tertiary,
  geral: CHART_COLORS.quaternary,
}

export function ResultadosPage() {
  const { data: ors, loading: loadingOrs } = useOrs()
  const { data: retencao, loading: loadingRetencao } = useRetencao()

  return (
    <PageContainer>
      {/* Histogramas ORS */}
      <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-4">Distribuição ORS</h2>
      {loadingOrs ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <ChartSkeleton key={i} />)}
        </div>
      ) : ors ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {ors.distribuicao.map((d) => (
              <OrsHistogram
                key={d.dimensao}
                data={d.distribuicao}
                title={d.dimensao.charAt(0).toUpperCase() + d.dimensao.slice(1)}
                color={dimensionColors[d.dimensao] ?? CHART_COLORS.muted}
              />
            ))}
          </div>

          <div className="mb-8">
            <OrsEvolutionChart data={ors.evolucao} />
          </div>

          {/* KPIs Satisfação */}
          <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-4">Satisfação</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <KpiCard
              label="Quer continuar c/ terapeuta"
              value={ors.satisfacao.continuar_terapeuta_pct ?? 0}
              format={formatPercent}
              icon={ThumbsUp}
              index={0}
              tooltip={METRIC_TOOLTIPS.continuar_terapeuta}
            />
            <KpiCard
              label="Quer continuar na Allos"
              value={ors.satisfacao.continuar_allos_pct ?? 0}
              format={formatPercent}
              icon={Building2}
              index={1}
              tooltip={METRIC_TOOLTIPS.continuar_allos}
            />
            <KpiCard
              label="Qualidade média"
              value={ors.satisfacao.qualidade_media ?? 0}
              format={(v) => v.toFixed(2)}
              icon={Heart}
              index={2}
              tooltip={METRIC_TOOLTIPS.qualidade_media}
            />
          </div>
        </>
      ) : null}

      {/* Retenção */}
      <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-4">Retenção</h2>
      {loadingRetencao ? (
        <ChartSkeleton />
      ) : retencao ? (
        <div className="max-w-2xl">
          <RetentionFunnel data={retencao} />
        </div>
      ) : null}
    </PageContainer>
  )
}
