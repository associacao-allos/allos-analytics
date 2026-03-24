import { memo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../../utils/chartStyles'
import type { OrsEvolucao } from '../../types/clinico'

interface Props {
  data: OrsEvolucao[]
}

const lines = [
  { key: 'individual', color: CHART_COLORS.primary, label: 'Individual' },
  { key: 'interpessoal', color: CHART_COLORS.secondary, label: 'Interpessoal' },
  { key: 'social', color: CHART_COLORS.tertiary, label: 'Social' },
  { key: 'geral', color: CHART_COLORS.quaternary, label: 'Geral' },
]

export const OrsEvolutionChart = memo(function OrsEvolutionChart({ data }: Props) {
  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">Evolução ORS</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
          <XAxis dataKey="periodo" tick={TICK_STYLE} />
          <YAxis domain={[0, 10]} tick={TICK_STYLE} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          {lines.map((l) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              stroke={l.color}
              strokeWidth={2}
              dot={false}
              name={l.label}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
})
