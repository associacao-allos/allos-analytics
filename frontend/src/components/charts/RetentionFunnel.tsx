import { memo } from 'react'
import { CARD_CLASS } from '../../utils/chartStyles'
import type { RetencaoResponse } from '../../types/clinico'

interface Props {
  data: RetencaoResponse
}

export const RetentionFunnel = memo(function RetentionFunnel({ data }: Props) {
  const stages = [
    { label: 'Total pacientes', value: data.total_pacientes, color: 'bg-primary-500' },
    { label: 'Ativos', value: data.ativos, color: 'bg-emerald-500' },
    { label: 'Em alta', value: data.em_alta, color: 'bg-amber-500' },
    { label: 'Desistências', value: data.desistencias, color: 'bg-red-500' },
  ]

  const max = Math.max(...stages.map((s) => s.value), 1)

  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">Funil de retenção</h3>
      <div className="space-y-3">
        {stages.map((stage) => {
          const widthPct = (stage.value / max) * 100
          return (
            <div key={stage.label}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-stone-600 dark:text-stone-400">{stage.label}</span>
                <span className="font-mono text-stone-900 dark:text-stone-50">{stage.value}</span>
              </div>
              <div className="h-6 bg-stone-100 dark:bg-stone-800 rounded-md overflow-hidden">
                <div
                  className={`h-full ${stage.color} rounded-md transition-all duration-500`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {data.tempo_medio_tratamento_dias != null && (
        <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">
          Tempo médio de tratamento: <span className="font-mono font-medium text-stone-900 dark:text-stone-50">{Math.round(data.tempo_medio_tratamento_dias)} dias</span>
        </p>
      )}
    </div>
  )
})
