import { memo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import type { TerapeutaResumo } from '../../types/terapeuta'

interface Props {
  data: TerapeutaResumo[]
}

export const NucleoDonutChart = memo(function NucleoDonutChart({ data }: Props) {
  const byNucleo = data.reduce<Record<string, number>>((acc, t) => {
    const nucleo = t.nucleo || 'Sem núcleo'
    acc[nucleo] = (acc[nucleo] || 0) + 1
    return acc
  }, {})

  const chartData = Object.entries(byNucleo)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6">
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        Distribuição por núcleo
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
          >
            {chartData.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS.series[i % CHART_COLORS.series.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '8px',
              color: '#fafaf9',
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: '12px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
})
