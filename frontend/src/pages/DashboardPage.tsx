import { Users, UserCheck, CalendarCheck, Activity, Heart, DollarSign } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { ConsultasAreaChart } from '../components/charts/ConsultasAreaChart'
import { TopTerapeutasBarChart } from '../components/charts/TopTerapeutasBarChart'
import { NucleoDonutChart } from '../components/charts/NucleoDonutChart'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { useDashboard } from '../hooks/useDashboard'
import { useTerapeutas } from '../hooks/useTerapeutas'
import { formatCurrency } from '../utils/formatters'

export function DashboardPage() {
  const { data, loading } = useDashboard()
  const { data: terapeutas, loading: loadingTerapeutas } = useTerapeutas()

  const kpis = data
    ? [
        { label: 'Terapeutas ativos', value: data.terapeutas_ativos, icon: Users },
        { label: 'Pacientes ativos', value: data.pacientes_ativos, icon: UserCheck },
        { label: 'Consultas (mês)', value: data.consultas_mes_atual, icon: CalendarCheck },
        { label: 'Cons./pac./mês', value: data.consultas_por_paciente_mes, icon: Activity, format: (v: number) => v.toFixed(1) },
        { label: 'Delta ORS médio', value: data.delta_ors_medio_global, icon: Heart, format: (v: number) => (v >= 0 ? '+' : '') + v.toFixed(2) },
        { label: 'Receita (mês)', value: data.receita_mes_atual, icon: DollarSign, format: formatCurrency },
      ]
    : []

  return (
    <PageContainer>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <KpiCardSkeleton key={i} />)
          : kpis.map((kpi, i) => (
              <KpiCard key={kpi.label} index={i} {...kpi} />
            ))}
      </div>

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
