import { memo } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS } from '../../utils/chartStyles'
import type { ORSDimensoes } from '../../types/terapeuta'

interface Props {
  data: ORSDimensoes
  title?: string
}

const dimensionLabels: Record<string, string> = {
  individual: 'Individual',
  interpessoal: 'Interpessoal',
  social: 'Social',
  geral: 'Geral',
}

export const OrsRadarChart = memo(function OrsRadarChart({ data, title = 'ORS — 4 dimensões' }: Props) {
  const chartData = Object.entries(dimensionLabels).map(([key, label]) => ({
    subject: label,
    value: data[key as keyof ORSDimensoes] ?? 0,
  }))

  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={280}>
        <RadarChart data={chartData}>
          <PolarGrid className="stroke-stone-200 dark:stroke-stone-700" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 12 }} />
          <PolarRadiusAxis domain={[0, 10]} tick={{ fill: '#78716c', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Radar
            dataKey="value"
            stroke={CHART_COLORS.primary}
            fill={CHART_COLORS.primary}
            fillOpacity={0.2}
            strokeWidth={2}
            name="ORS"
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
})
