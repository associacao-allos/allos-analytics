import { memo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../../utils/chartStyles'
import type { GrupoComparativo } from '../../types/comparativo'

interface Props {
  data: GrupoComparativo[]
  metric: string
  metricLabel: string
}

export const GroupedBarChart = memo(function GroupedBarChart({ data, metric, metricLabel }: Props) {
  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        {metricLabel} por grupo
      </h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
          <XAxis type="number" tick={TICK_STYLE} />
          <YAxis dataKey="grupo" type="category" width={120} tick={{ fill: '#78716c', fontSize: 11 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey={metric} fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} name={metricLabel} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
})
