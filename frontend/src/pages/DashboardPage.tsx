import { UserCheck, Activity, Heart, CreditCard, ShieldCheck, Users, CalendarCheck, DollarSign, ArrowUpDown } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { ConsultasAreaChart } from '../components/charts/ConsultasAreaChart'
import { ReceitaAreaChart } from '../components/charts/ReceitaAreaChart'
import { TopTerapeutasBarChart } from '../components/charts/TopTerapeutasBarChart'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { useDashboard } from '../hooks/useDashboard'
import { useTerapeutas } from '../hooks/useTerapeutas'
import { formatCurrency } from '../utils/formatters'
import { CARD_CLASS } from '../utils/chartStyles'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'

export function DashboardPage() {
  const { data, loading } = useDashboard()
  const { data: terapeutas, loading: loadingTerapeutas } = useTerapeutas()

  const kpis = data
    ? [
        { label: 'Terapeutas ativos', value: data.terapeutas_ativos, icon: Users },
        { label: 'Pacientes ativos', value: data.pacientes_ativos, icon: UserCheck, tooltip: METRIC_TOOLTIPS.pacientes_ativos },
        { label: 'Consultas no mes', value: data.consultas_mes_atual, icon: CalendarCheck },
        {
          label: 'Cons./pac./mes (ant.)',
          value: data.consultas_por_paciente.mes_anterior,
          icon: Activity,
          format: (v: number) => v.toFixed(1),
          secondary: `${data.consultas_por_paciente.mes_atual.toFixed(1)} (parcial) · 2m: ${data.consultas_por_paciente.dois_meses_atras.toFixed(1)}`,
          tooltip: METRIC_TOOLTIPS.cons_pac_mes,
        },
        {
          label: 'Receita no mes',
          value: data.receita_mes_atual,
          icon: DollarSign,
          format: (v: number) => formatCurrency(v),
        },
        {
          label: '% Pagamento (ant.)',
          value: data.pct_pagamento.mes_anterior,
          icon: CreditCard,
          format: (v: number) => v.toFixed(1) + '%',
          secondary: `${data.pct_pagamento.mes_atual.toFixed(1)}% (parcial) · 2m: ${data.pct_pagamento.dois_meses_atras.toFixed(1)}%`,
          secondaryWarning: data.pct_pagamento.mes_anterior < 50,
          tooltip: METRIC_TOOLTIPS.pct_pagamento,
        },
        {
          label: 'Delta ORS medio',
          value: data.delta_ors_medio_global,
          icon: Heart,
          format: (v: number) => (v >= 0 ? '+' : '') + v.toFixed(2),
          secondary: `ORS absoluto: ${data.ors_medio_global.toFixed(1)}`,
          tooltip: METRIC_TOOLTIPS.delta_ors,
        },
        {
          label: 'Consolidados',
          value: data.pacientes_consolidados,
          icon: ShieldCheck,
          secondary: `${data.pct_consolidados.toFixed(1)}% dos ativos${data.tempo_primeira_sessao_dias != null ? ` · 1a sessao: ${data.tempo_primeira_sessao_dias.toFixed(0)}d` : ''}`,
          tooltip: METRIC_TOOLTIPS.consolidados,
        },
      ]
    : []

  const fluxo = data?.fluxo_pacientes
  const pag = data?.pct_pagamento

  return (
    <PageContainer>
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <KpiCardSkeleton key={i} />)
          : kpis.map((kpi, i) => (
              <KpiCard key={kpi.label} index={i} {...kpi} />
            ))}
      </div>

      {/* Pagamento + Fluxo */}
      {!loading && (pag || fluxo) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
          {pag && (
            <div className={CARD_CLASS}>
              <div className="flex items-center gap-2 mb-3">
                <CreditCard className="w-4 h-4 text-primary-500" />
                <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400">Pagamento no mes atual</h3>
              </div>
              <div className="flex items-baseline gap-3 mb-3">
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
                  {pag.mes_atual.toFixed(1)}%
                </span>
                <span className="text-sm text-stone-500 dark:text-stone-400">
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">{pag.pacientes_pagaram_mes_atual}</span> pagaram
                  {' · '}
                  <span className="text-red-500 dark:text-red-400 font-medium">{pag.pacientes_nao_pagaram_mes_atual}</span> nao
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(pag.mes_atual, 100)}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs text-stone-400">
                <span>Anterior: {pag.mes_anterior.toFixed(1)}%</span>
                <span>2 meses: {pag.dois_meses_atras.toFixed(1)}%</span>
              </div>
            </div>
          )}

          {fluxo && (
            <div className={CARD_CLASS}>
              <div className="flex items-center gap-2 mb-3">
                <ArrowUpDown className="w-4 h-4 text-primary-500" />
                <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400">Fluxo de pacientes (3 meses)</h3>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {([
                  { key: 'dois_meses_atras' as const, label: '2m atras' },
                  { key: 'mes_anterior' as const, label: 'Anterior' },
                  { key: 'mes_atual' as const, label: 'Atual' },
                ]).map(({ key, label }) => {
                  const m = fluxo[key]
                  return (
                    <div key={key} className="text-center">
                      <p className="text-xs text-stone-400 mb-1.5">{label}</p>
                      <div className="flex justify-center gap-2 text-xs">
                        <span className="text-emerald-600">+{m.entradas}</span>
                        <span className="text-amber-600">-{m.altas}</span>
                        <span className="text-red-500">-{m.desistencias}</span>
                      </div>
                      <p className={`text-xl font-bold tracking-tight mt-1 ${m.saldo >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                        {m.saldo >= 0 ? '+' : ''}{m.saldo}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
        {loading ? (
          <>
            <ChartSkeleton />
            <ChartSkeleton />
          </>
        ) : (
          <>
            {data && <ConsultasAreaChart data={data.trends} />}
            {data && <ReceitaAreaChart data={data.trends} />}
          </>
        )}
      </div>

      {!loadingTerapeutas && terapeutas.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <TopTerapeutasBarChart data={terapeutas} />
        </div>
      )}
    </PageContainer>
  )
}
