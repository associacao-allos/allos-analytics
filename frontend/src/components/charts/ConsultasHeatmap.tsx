import { memo } from 'react'
import type { TimelineItem } from '../../types/terapeuta'

interface Props {
  data: TimelineItem[]
}

const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export const ConsultasHeatmap = memo(function ConsultasHeatmap({ data }: Props) {
  // Aggregate consultas by month to create a simple intensity grid
  const maxConsultas = Math.max(...data.map((d) => d.consultas), 1)

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6">
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        Intensidade mensal
      </h3>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => (
          <div key={d} className="text-xs text-center text-stone-400 mb-1">{d}</div>
        ))}
        {data.map((item, i) => {
          const intensity = item.consultas / maxConsultas
          const opacity = Math.max(0.1, intensity)
          return (
            <div
              key={i}
              className="aspect-square rounded-sm"
              style={{ backgroundColor: `rgba(13, 148, 136, ${opacity})` }}
              title={`${item.mes}: ${item.consultas} consultas`}
            />
          )
        })}
      </div>
    </div>
  )
})
