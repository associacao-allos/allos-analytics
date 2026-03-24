import { memo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { TOOLTIP_STYLE } from '../../utils/chartStyles'
import type { ScoreCount } from '../../types/clinico'

interface Props {
  data: ScoreCount[]
  title: string
  color: string
}

export const OrsHistogram = memo(function OrsHistogram({ data, title, color }: Props) {
  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-4">
      <h4 className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-3">{title}</h4>
      <ResponsiveContainer width="100%" height={150}>
        <BarChart data={data}>
          <XAxis dataKey="score" tick={{ fill: '#78716c', fontSize: 10 }} />
          <YAxis tick={{ fill: '#78716c', fontSize: 10 }} width={30} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="count" fill={color} radius={[2, 2, 0, 0]} name="Respostas" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
})
