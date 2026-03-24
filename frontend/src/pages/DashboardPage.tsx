import { UserCheck, Activity, Heart, CreditCard, ShieldCheck, Clock, ArrowUpDown } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { ConsultasAreaChart } from '../components/charts/ConsultasAreaChart'
import { TopTerapeutasBarChart } from '../components/charts/TopTerapeutasBarChart'
import { NucleoDonutChart } from '../components/charts/NucleoDonutChart'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { useDashboard } from '../hooks/useDashboard'
import { useTerapeutas } from '../hooks/useTerapeutas'
import { CARD_CLASS } from '../utils/chartStyles'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'

export function DashboardPage() {
  const { data, loading } = useDashboard()
  const { data: terapeutas, loading: loadingTerapeutas } = useTerapeutas()

  const kpis = data
    ? [
        { label: 'Pacientes ativos', value: data.pacientes_ativos, icon: UserCheck, tooltip: METRIC_TOOLTIPS.pacientes_ativos },
        {
          label: 'Cons./pac./mês (anterior)',
          value: data.consultas_por_paciente.mes_anterior,
          icon: Activity,
          format: (v: number) => v.toFixed(1),
          secondary: `${data.consultas_por_paciente.mes_atual.toFixed(1)} (parcial)`,
          tooltip: METRIC_TOOLTIPS.cons_pac_mes,
        },
        {
          label: '% Pagamento (anterior)',
          value: data.pct_pagamento.mes_anterior,
          icon: CreditCard,
          format: (v: number) => v.toFixed(1) + '%',
          secondary: `${data.pct_pagamento.mes_atual.toFixed(1)}% (parcial)`,
          secondaryWarning: data.pct_pagamento.mes_anterior < 50,
          tooltip: METRIC_TOOLTIPS.pct_pagamento,
        },
        {
          label: 'Delta ORS médio',
          value: data.delta_ors_medio_global,
          icon: Heart,
          format: (v: number) => (v >= 0 ? '+' : '') + v.toFixed(2),
          tooltip: METRIC_TOOLTIPS.delta_ors,
        },
        {
          label: 'Consolidados',
          value: data.pacientes_consolidados,
          icon: ShieldCheck,
          secondary: `${data.pct_consolidados.toFixed(1)}% dos ativos`,
          tooltip: METRIC_TOOLTIPS.consolidados,
        },
        {
          label: 'Tempo 1ª sessão',
          value: data.tempo_primeira_sessao_dias ?? 0,
          icon: Clock,
          format: (v: number) => v.toFixed(1) + 'd',
          tooltip: METRIC_TOOLTIPS.tempo_primeira_sessao,
        },
      ]
    : []

  const fluxo = data?.fluxo_pacientes

  return (
    <PageContainer>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <KpiCardSkeleton key={i} />)
          : kpis.map((kpi, i) => (
              <KpiCard key={kpi.label} index={i} {...kpi} />
            ))}
      </div>

      {/* Fluxo de pacientes */}
      {!loading && fluxo && (
        <div className={`${CARD_CLASS} mb-6`}>
          <div className="flex items-center gap-2 mb-4">
            <ArrowUpDown className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400">Fluxo de pacientes (últimos 3 meses)</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {([
              { key: 'dois_meses_atras' as const, label: '2 meses atrás' },
              { key: 'mes_anterior' as const, label: 'Mês anterior' },
              { key: 'mes_atual' as const, label: 'Mês atual (parcial)' },
            ]).map(({ key, label }) => {
              const m = fluxo[key]
              return (
                <div key={key} className="text-center">
                  <p className="text-xs text-stone-400 mb-2">{label}</p>
                  <div className="flex justify-center gap-4 text-sm">
                    <span className="text-emerald-600">+{m.entradas}</span>
                    <span className="text-amber-600">-{m.altas} alta</span>
                    <span className="text-red-500">-{m.desistencias} desist.</span>
                  </div>
                  <p className={`text-lg font-bold font-mono mt-1 ${m.saldo >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    saldo: {m.saldo >= 0 ? '+' : ''}{m.saldo}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {loading ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
          </>
        ) : (
          <>
            {data && <ConsultasAreaChart data={data.trends} />}
            {!loadingTerapeutas && <TopTerapeutasBarChart data={terapeutas} />}
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loadingTerapeutas ? (
          <ChartSkeleton />
        ) : (
          <NucleoDonutChart data={terapeutas} />
        )}
      </div>
    </PageContainer>
  )
}
