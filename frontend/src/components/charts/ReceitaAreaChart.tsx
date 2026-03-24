import { memo } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../../utils/chartStyles'
import { formatMonth, formatCurrency } from '../../utils/formatters'
import type { TimelineItem } from '../../types/terapeuta'

interface Props {
  data: TimelineItem[]
}

export const ReceitaAreaChart = memo(function ReceitaAreaChart({ data }: Props) {
  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">Receita mensal</h3>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorReceita" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.2} />
              <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
          <XAxis dataKey="mes" tickFormatter={formatMonth} tick={TICK_STYLE} />
          <YAxis tickFormatter={(v) => formatCurrency(v)} tick={TICK_STYLE} />
          <Tooltip
            labelFormatter={(l) => formatMonth(String(l))}
            formatter={(v) => [formatCurrency(Number(v)), 'Receita']}
            contentStyle={TOOLTIP_STYLE}
          />
          <Area
            type="monotone"
            dataKey="receita"
            stroke={CHART_COLORS.secondary}
            fillOpacity={1}
            fill="url(#colorReceita)"
            strokeWidth={2}
            name="Receita"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
})
