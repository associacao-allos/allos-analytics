import { memo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import type { TerapeutaResumo } from '../../types/terapeuta'

interface Props {
  data: TerapeutaResumo[]
}

export const TopTerapeutasBarChart = memo(function TopTerapeutasBarChart({ data }: Props) {
  const top10 = [...data]
    .sort((a, b) => b.consultas_realizadas - a.consultas_realizadas)
    .slice(0, 10)
    .map((t) => ({
      nome: t.nome.split(' ').slice(0, 2).join(' '),
      consultas: t.consultas_realizadas,
    }))

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6">
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        Top 10 terapeutas (consultas realizadas)
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={top10} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
          <XAxis type="number" tick={{ fill: '#78716c', fontSize: 12 }} />
          <YAxis
            dataKey="nome"
            type="category"
            width={120}
            tick={{ fill: '#78716c', fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1c1917',
              border: '1px solid #44403c',
              borderRadius: '8px',
              color: '#fafaf9',
            }}
          />
          <Bar dataKey="consultas" fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} name="Consultas" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
})
