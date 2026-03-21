import { Trophy } from 'lucide-react'
import type { GrupoComparativo } from '../../types/comparativo'
import { InfoTooltip } from '../ui/InfoTooltip'

interface Props {
  data: GrupoComparativo[]
  metric: string
  metricLabel: string
  formatValue?: (v: number) => string
  metricTooltip?: string
}

export function RankingTable({ data, metric, metricLabel, formatValue, metricTooltip }: Props) {
  const sorted = [...data].sort(
    (a, b) => ((b as unknown as Record<string, number>)[metric] ?? 0) - ((a as unknown as Record<string, number>)[metric] ?? 0)
  )

  const medalColors = ['text-amber-400', 'text-stone-400', 'text-amber-700']

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden">
      <div className="px-4 py-3 border-b border-stone-100 dark:border-stone-800">
        <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400">Ranking — {metricLabel}</h3>
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-stone-100 dark:border-stone-800">
            <th className="text-left px-4 py-2.5 text-xs uppercase tracking-wider text-stone-500 font-medium w-12">#</th>
            <th className="text-left px-4 py-2.5 text-xs uppercase tracking-wider text-stone-500 font-medium">Grupo</th>
            <th className="text-right px-4 py-2.5 text-xs uppercase tracking-wider text-stone-500 font-medium">{metricLabel}{metricTooltip && <InfoTooltip text={metricTooltip} />}</th>
            <th className="text-right px-4 py-2.5 text-xs uppercase tracking-wider text-stone-500 font-medium">N</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
          {sorted.map((g, i) => {
            const val = (g as unknown as Record<string, number>)[metric] ?? 0
            return (
              <tr key={g.grupo} className="hover:bg-stone-50 dark:hover:bg-stone-800/50 transition">
                <td className="px-4 py-2.5 text-sm">
                  {i < 3 ? (
                    <Trophy className={`w-4 h-4 ${medalColors[i]}`} />
                  ) : (
                    <span className="text-stone-400">{i + 1}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-sm font-medium text-stone-900 dark:text-stone-50">{g.grupo}</td>
                <td className="px-4 py-2.5 text-sm font-mono text-right text-stone-900 dark:text-stone-50">
                  {formatValue ? formatValue(val) : val.toFixed(1)}
                </td>
                <td className="px-4 py-2.5 text-sm text-right text-stone-500">{g.n_terapeutas}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
