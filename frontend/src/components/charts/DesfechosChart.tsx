import { memo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { TOOLTIP_STYLE, CARD_CLASS } from '../../utils/chartStyles'
import type { Desfechos } from '../../types/terapeuta'

interface Props {
  data: Desfechos
}

export const DesfechosChart = memo(function DesfechosChart({ data }: Props) {
  const chartData = [
    { name: 'Altas', value: data.altas },
    { name: 'Desistências', value: data.desistencias },
  ]
  const colors = ['#059669', '#DC2626']

  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">Desfechos</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={chartData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
            {chartData.map((_, i) => (
              <Cell key={i} fill={colors[i]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
})
