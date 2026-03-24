import { memo } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { formatMonth } from '../../utils/formatters'
import type { TrendItem } from '../../types/dashboard'

interface Props {
  data: TrendItem[]
}

export const ConsultasAreaChart = memo(function ConsultasAreaChart({ data }: Props) {
  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6">
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        Consultas por mês
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorConsultas" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.2} />
              <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
          <XAxis
            dataKey="mes"
            tickFormatter={formatMonth}
            className="text-xs"
            tick={{ fill: '#78716c', fontSize: 12 }}
          />
          <YAxis tick={{ fill: '#78716c', fontSize: 12 }} />
          <Tooltip
            labelFormatter={(label) => formatMonth(String(label))}
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '8px',
              color: '#fafaf9',
            }}
          />
          <Area
            type="monotone"
            dataKey="consultas"
            stroke={CHART_COLORS.primary}
            fillOpacity={1}
            fill="url(#colorConsultas)"
            strokeWidth={2}
            name="Consultas"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
})
