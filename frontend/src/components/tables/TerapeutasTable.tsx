import { useState, useMemo } from 'react'
import { Search, ChevronUp, ChevronDown } from 'lucide-react'
import type { TerapeutaResumo } from '../../types/terapeuta'
import { InfoTooltip } from '../ui/InfoTooltip'
import { METRIC_TOOLTIPS } from '../../utils/metricTooltips'

type SortField = 'nome' | 'nucleo' | 'abordagem' | 'pacientes_ativos' | 'cons_pac_mes' | 'pct_pagamento_mes' | 'pacientes_consolidados' | 'delta_ors_medio'
type SortDir = 'asc' | 'desc'

interface Props {
  data: TerapeutaResumo[]
  onRowClick: (id: number) => void
}

const columns: { key: SortField; label: string; tooltip?: string }[] = [
  { key: 'nome', label: 'Nome' },
  { key: 'nucleo', label: 'Núcleo' },
  { key: 'pacientes_ativos', label: 'Pacientes', tooltip: METRIC_TOOLTIPS.col_pacientes },
  { key: 'cons_pac_mes', label: 'Cons./pac./mês', tooltip: METRIC_TOOLTIPS.cons_pac_mes },
  { key: 'pct_pagamento_mes', label: '% Pagamento', tooltip: METRIC_TOOLTIPS.pct_pagamento },
  { key: 'pacientes_consolidados', label: 'Consolidados', tooltip: METRIC_TOOLTIPS.consolidados },
  { key: 'delta_ors_medio', label: 'Delta ORS', tooltip: METRIC_TOOLTIPS.delta_ors },
]

function getSortValue(t: TerapeutaResumo, field: SortField): string | number | null {
  switch (field) {
    case 'cons_pac_mes': return t.consultas_por_paciente.mes_anterior
    case 'pct_pagamento_mes': return t.pct_pagamento.mes_anterior
    default: return t[field] as string | number | null
  }
}

export function TerapeutasTable({ data, onRowClick }: Props) {
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<SortField>('nome')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const filtered = useMemo(() => {
    let result = data
    if (search) {
      const q = search.toLowerCase()
      result = result.filter((t) => t.nome.toLowerCase().includes(q))
    }
    return [...result].sort((a, b) => {
      const av = getSortValue(a, sortField)
      const bv = getSortValue(b, sortField)
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number)
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, search, sortField, sortDir])

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortDir === 'asc' ? (
      <ChevronUp className="w-3.5 h-3.5 inline ml-1" />
    ) : (
      <ChevronDown className="w-3.5 h-3.5 inline ml-1" />
    )
  }

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden">
      <div className="p-4 border-b border-stone-100 dark:border-stone-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            placeholder="Buscar terapeuta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 dark:border-stone-600 bg-stone-50 dark:bg-stone-800 text-sm text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-stone-100 dark:border-stone-800">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className="text-left px-4 py-3 text-xs uppercase tracking-wider text-stone-500 font-medium cursor-pointer hover:text-stone-700 dark:hover:text-stone-300 select-none"
                >
                  {col.label}
                  {col.tooltip && <InfoTooltip text={col.tooltip} />}
                  <SortIcon field={col.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.map((t) => (
              <tr
                key={t.id}
                onClick={() => onRowClick(t.id)}
                className="hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition"
              >
                <td className="px-4 py-3 text-sm font-medium text-stone-900 dark:text-stone-50">{t.nome}</td>
                <td className="px-4 py-3 text-sm text-stone-600 dark:text-stone-400">{t.nucleo ?? '—'}</td>
                <td className="px-4 py-3 text-sm font-mono text-stone-900 dark:text-stone-50">{t.pacientes_ativos}</td>
                <td className="px-4 py-3 text-sm font-mono text-stone-900 dark:text-stone-50">
                  {t.consultas_por_paciente.mes_anterior.toFixed(1)}
                  <span className="text-xs text-stone-400 ml-1">({t.consultas_por_paciente.mes_atual.toFixed(1)})</span>
                </td>
                <td className="px-4 py-3 text-sm font-mono">
                  <span className={t.pct_pagamento.mes_anterior < 50 ? 'text-red-500' : 'text-stone-900 dark:text-stone-50'}>
                    {t.pct_pagamento.mes_anterior.toFixed(0)}%
                  </span>
                  <span className="text-xs text-stone-400 ml-1">({t.pct_pagamento.mes_atual.toFixed(0)}%)</span>
                </td>
                <td className="px-4 py-3 text-sm font-mono text-stone-900 dark:text-stone-50">
                  {t.pacientes_consolidados}
                  <span className="text-xs text-stone-400 ml-1">({t.pct_consolidados.toFixed(0)}%)</span>
                </td>
                <td className="px-4 py-3 text-sm font-mono text-stone-900 dark:text-stone-50">
                  {t.delta_ors_medio != null ? (t.delta_ors_medio >= 0 ? '+' : '') + t.delta_ors_medio.toFixed(1) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="p-8 text-center text-sm text-stone-400">Nenhum terapeuta encontrado</div>
      )}
    </div>
  )
}
