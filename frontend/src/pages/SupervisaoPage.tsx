import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, ArrowUpDown, AlertTriangle } from 'lucide-react'
import { motion } from 'framer-motion'
import { PageContainer } from '../components/ui/PageContainer'
import { TableSkeleton } from '../components/ui/TableSkeleton'
import { InfoTooltip } from '../components/ui/InfoTooltip'
import { useSupervisionTerapeutas } from '../hooks/useSupervision'
import { useAuth } from '../contexts/AuthContext'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'
import type { SupervisaoTerapeutaResumo } from '../types/supervisao'

type SortKey = 'nome' | 'pacientes_ativos' | 'cons_pac' | 'pct_pagamento' | 'delta_ors' | 'fluxo' | 'alertas'

function getSortValue(t: SupervisaoTerapeutaResumo, key: SortKey): number | string {
  switch (key) {
    case 'nome': return t.nome.toLowerCase()
    case 'pacientes_ativos': return t.pacientes_ativos
    case 'cons_pac': return t.consultas_por_paciente_mes.mes_anterior
    case 'pct_pagamento': return t.pct_pagamento.mes_anterior
    case 'delta_ors': return t.delta_ors_medio ?? -999
    case 'fluxo': return t.fluxo_mes.saldo
    case 'alertas': return t.pacientes_em_alerta
  }
}

export function SupervisaoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data, loading } = useSupervisionTerapeutas()
  const [sortKey, setSortKey] = useState<SortKey>('alertas')
  const [sortAsc, setSortAsc] = useState(false)

  const sorted = useMemo(() => {
    const copy = [...data]
    copy.sort((a, b) => {
      const va = getSortValue(a, sortKey)
      const vb = getSortValue(b, sortKey)
      if (va < vb) return sortAsc ? -1 : 1
      if (va > vb) return sortAsc ? 1 : -1
      return 0
    })
    return copy
  }, [data, sortKey, sortAsc])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc)
    else { setSortKey(key); setSortAsc(false) }
  }

  const initials = user?.username?.slice(0, 2).toUpperCase() ?? '?'

  return (
    <PageContainer>
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
          {initials}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2">
            <Eye className="w-6 h-6 text-primary-500" />
            Supervisão — {user?.username}
          </h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {data.length} terapeuta{data.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <motion.div
          className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 dark:border-stone-800 text-left text-stone-500 dark:text-stone-400">
                  <Th label="Terapeuta" sortKey="nome" current={sortKey} onSort={toggleSort} />
                  <Th label="Pac. ativos" sortKey="pacientes_ativos" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.pacientes_ativos} />
                  <Th label="Cons./pac./mês" sortKey="cons_pac" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.cons_pac_mes} />
                  <Th label="% Pgto" sortKey="pct_pagamento" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.pct_pagamento} />
                  <Th label="ORS Δ" sortKey="delta_ors" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.delta_ors} />
                  <Th label="Fluxo" sortKey="fluxo" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.fluxo_pacientes} />
                  <Th label="Alertas" sortKey="alertas" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.sup_alertas} />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {sorted.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => navigate(`/supervisao/${t.id}`)}
                    className="hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-stone-900 dark:text-stone-50">{t.nome}</td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{t.pacientes_ativos}</td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300">
                      <span className="font-mono">{t.consultas_por_paciente_mes.mes_anterior}</span>
                      <span className="text-xs text-stone-400 ml-1">
                        ({t.consultas_por_paciente_mes.mes_atual} parcial)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={t.pct_pagamento.mes_anterior < 50 ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-stone-700 dark:text-stone-300'}>
                        {t.pct_pagamento.mes_anterior}%
                      </span>
                      <span className="text-xs text-stone-400 ml-1">
                        ({t.pct_pagamento.mes_atual}%)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {t.delta_ors_medio !== null ? (
                        <span className={t.delta_ors_medio >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                          {t.delta_ors_medio > 0 ? '+' : ''}{t.delta_ors_medio}
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <FluxoBadge saldo={t.fluxo_mes.saldo} />
                    </td>
                    <td className="px-4 py-3">
                      {t.pacientes_em_alerta > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                          <AlertTriangle className="w-3 h-3" />
                          {t.pacientes_em_alerta}
                        </span>
                      ) : (
                        <span className="text-stone-400 text-xs">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </PageContainer>
  )
}

function FluxoBadge({ saldo }: { saldo: number }) {
  if (saldo > 0) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">+{saldo}</span>
  if (saldo < 0) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">{saldo}</span>
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400">0</span>
}

function Th({ label, sortKey, current, onSort, tooltip }: {
  label: string
  sortKey: SortKey
  current: SortKey
  onSort: (k: SortKey) => void
  tooltip?: string
}) {
  const active = current === sortKey
  return (
    <th
      className="px-4 py-3 font-medium text-xs uppercase tracking-wider cursor-pointer select-none hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
      onClick={() => onSort(sortKey)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {tooltip && <InfoTooltip text={tooltip} />}
        <ArrowUpDown className={`w-3 h-3 ${active ? 'text-primary-500' : 'text-stone-300 dark:text-stone-600'}`} />
      </span>
    </th>
  )
}
