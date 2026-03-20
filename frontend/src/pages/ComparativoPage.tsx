import { useState } from 'react'
import { PageContainer } from '../components/ui/PageContainer'
import { ChipSelector } from '../components/ui/ChipSelector'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { GroupedBarChart } from '../components/charts/GroupedBarChart'
import { RadarOverlayChart } from '../components/charts/RadarOverlayChart'
import { RankingTable } from '../components/tables/RankingTable'
import { useComparativo } from '../hooks/useComparativo'
import { formatCurrency } from '../utils/formatters'

const grupoOptions = [
  { value: 'nucleo', label: 'Núcleo' },
  { value: 'abordagem', label: 'Abordagem' },
  { value: 'decano', label: 'Decano' },
  { value: 'clinica', label: 'Clínica' },
  { value: 'modalidade', label: 'Modalidade' },
]

const metricOptions = [
  { value: 'consultas_por_paciente_mes_media', label: 'Cons./pac./mês', format: (v: number) => v.toFixed(1) },
  { value: 'delta_ors_medio', label: 'Delta ORS médio', format: (v: number) => (v >= 0 ? '+' : '') + v.toFixed(2) },
  { value: 'pacientes_ativos_media', label: 'Pacientes ativos (média)', format: (v: number) => v.toFixed(1) },
  { value: 'receita_media', label: 'Receita média', format: formatCurrency },
]

export function ComparativoPage() {
  const [grupoPor, setGrupoPor] = useState('nucleo')
  const [metricKey, setMetricKey] = useState('consultas_por_paciente_mes_media')
  const { data, loading } = useComparativo(grupoPor)

  const selectedMetric = metricOptions.find((m) => m.value === metricKey) ?? metricOptions[0]

  return (
    <PageContainer>
      <ChipSelector options={grupoOptions} selected={grupoPor} onChange={setGrupoPor} />

      <div className="mb-6">
        <select
          value={metricKey}
          onChange={(e) => setMetricKey(e.target.value)}
          className="rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 px-3 py-2 text-sm text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {metricOptions.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <GroupedBarChart data={data.grupos} metric={metricKey} metricLabel={selectedMetric.label} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RadarOverlayChart grupos={data.grupos} />
            <RankingTable
              data={data.grupos}
              metric={metricKey}
              metricLabel={selectedMetric.label}
              formatValue={selectedMetric.format}
            />
          </div>
        </div>
      ) : null}
    </PageContainer>
  )
}
