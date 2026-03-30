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

function semaforoClass(value: number, green: number, yellow: number, invert = false): string {
  if (invert) {
    if (value <= green) return 'bg-emerald-100/60 dark:bg-emerald-900/25'
    if (value <= yellow) return 'bg-amber-100/60 dark:bg-amber-900/25'
    return 'bg-red-100/60 dark:bg-red-900/25'
  }
  if (value >= green) return 'bg-emerald-100/60 dark:bg-emerald-900/25'
  if (value >= yellow) return 'bg-amber-100/60 dark:bg-amber-900/25'
  return 'bg-red-100/60 dark:bg-red-900/25'
}

export function SupervisaoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data, medias, loading } = useSupervisionTerapeutas()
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

  const displayName = user?.nome || user?.username || '?'
  const initials = displayName.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <PageContainer>
      <div className="flex items-center gap-3 sm:gap-4 mb-6">
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-sm sm:text-lg shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-50 flex items-center gap-2 truncate">
            <Eye className="w-5 h-5 text-primary-500 shrink-0 hidden sm:block" />
            {displayName}
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            {data.length} terapeuta{data.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Group averages */}
      {!loading && data.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 mb-4 px-3 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800/50 text-xs sm:text-sm">
          <span className="text-stone-400 font-medium">Media:</span>
          <span className="text-stone-600 dark:text-stone-300">
            Cons./pac. <strong>{medias.cons_pac_mes}</strong>
          </span>
          <span className="text-stone-600 dark:text-stone-300">
            Pgto <strong>{medias.pct_pagamento}%</strong>
          </span>
          {medias.delta_ors !== null && (
            <span className="text-stone-600 dark:text-stone-300">
              ORS <strong>{medias.delta_ors > 0 ? '+' : ''}{medias.delta_ors}</strong>
            </span>
          )}
        </div>
      )}

      {/* Mobile: card layout / Desktop: table */}
      {loading ? (
        <TableSkeleton />
      ) : (
        <>
          {/* Mobile cards */}
          <div className="sm:hidden space-y-3">
            {sorted.map((t) => (
              <MobileCard key={t.id} t={t} medias={medias} onClick={() => navigate(`/supervisao/${t.id}`)} />
            ))}
          </div>

          {/* Desktop table */}
          <motion.div
            className="hidden sm:block rounded-2xl border border-stone-200 dark:border-stone-700/60 bg-white dark:bg-stone-900/80 overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 dark:border-stone-800 text-left text-stone-500 dark:text-stone-400">
                    <Th label="Terapeuta" sortKey="nome" current={sortKey} onSort={toggleSort} />
                    <Th label="Pac." sortKey="pacientes_ativos" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.pacientes_ativos} />
                    <Th label="Cons./pac." sortKey="cons_pac" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.cons_pac_mes} />
                    <Th label="% Pgto" sortKey="pct_pagamento" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.pct_pagamento} />
                    <Th label="ORS Δ" sortKey="delta_ors" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.delta_ors} />
                    <Th label="Fluxo" sortKey="fluxo" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.fluxo_pacientes} />
                    <Th label="Alertas" sortKey="alertas" current={sortKey} onSort={toggleSort} tooltip={METRIC_TOOLTIPS.sup_alertas} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {sorted.map((t) => {
                    const consPac = t.consultas_por_paciente_mes.mes_anterior
                    const pctPag = t.pct_pagamento.mes_anterior
                    const ors = t.delta_ors_medio

                    return (
                      <tr
                        key={t.id}
                        onClick={() => navigate(`/supervisao/${t.id}`)}
                        className="hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-stone-900 dark:text-stone-50 whitespace-nowrap">{t.nome}</td>
                        <td className="px-4 py-3 text-stone-700 dark:text-stone-300 text-center">{t.pacientes_ativos}</td>
                        <td className={`px-4 py-3 text-center ${semaforoClass(consPac, 3.0, 2.0)}`}>
                          <span className="font-medium">{consPac}</span>
                          <Dot value={consPac} avg={medias.cons_pac_mes} />
                        </td>
                        <td className={`px-4 py-3 text-center ${semaforoClass(pctPag, 70, 50)}`}>
                          <span className="font-medium">{pctPag}%</span>
                          <Dot value={pctPag} avg={medias.pct_pagamento} />
                        </td>
                        <td className={`px-4 py-3 text-center ${ors !== null ? semaforoClass(ors, 0, -1) : ''}`}>
                          {ors !== null ? (
                            <>
                              <span className={ors >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-red-600 dark:text-red-400 font-medium'}>
                                {ors > 0 ? '+' : ''}{ors}
                              </span>
                              {medias.delta_ors !== null && <Dot value={ors} avg={medias.delta_ors} />}
                            </>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <FluxoBadge saldo={t.fluxo_mes.saldo} />
                        </td>
                        <td className="px-4 py-3 text-center">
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
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-2.5 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-3 text-[11px] text-stone-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-800" /> Bom
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-200 dark:bg-amber-800" /> Atencao
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-200 dark:bg-red-800" /> Critico
              </span>
              <span className="flex items-center gap-1.5 ml-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Acima da media
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 ml-0.5" /> Abaixo
              </span>
            </div>
          </motion.div>
        </>
      )}
    </PageContainer>
  )
}

/** Mobile card for each terapeuta */
function MobileCard({ t, medias, onClick }: {
  t: SupervisaoTerapeutaResumo
  medias: { cons_pac_mes: number; pct_pagamento: number; delta_ors: number | null }
  onClick: () => void
}) {
  const consPac = t.consultas_por_paciente_mes.mes_anterior
  const pctPag = t.pct_pagamento.mes_anterior
  const ors = t.delta_ors_medio

  return (
    <div
      onClick={onClick}
      className="rounded-xl border border-stone-200 dark:border-stone-700/60 bg-white dark:bg-stone-900/80 p-4 active:bg-stone-50 dark:active:bg-stone-800/50 cursor-pointer transition-colors"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-medium text-stone-900 dark:text-stone-50 truncate">{t.nome}</span>
        <div className="flex items-center gap-2 shrink-0">
          {t.pacientes_em_alerta > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
              <AlertTriangle className="w-3 h-3" />
              {t.pacientes_em_alerta}
            </span>
          )}
          <span className="text-xs text-stone-400">{t.pacientes_ativos} pac.</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <MetricPill
          label="Cons./pac."
          value={String(consPac)}
          className={semaforoClass(consPac, 3.0, 2.0)}
        />
        <MetricPill
          label="% Pgto"
          value={`${pctPag}%`}
          className={semaforoClass(pctPag, 70, 50)}
        />
        <MetricPill
          label="ORS Δ"
          value={ors !== null ? `${ors > 0 ? '+' : ''}${ors}` : '—'}
          className={ors !== null ? semaforoClass(ors, 0, -1) : 'bg-stone-100 dark:bg-stone-800'}
        />
      </div>
    </div>
  )
}

function MetricPill({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={`rounded-lg px-2 py-1.5 text-center ${className}`}>
      <p className="text-[10px] text-stone-400 dark:text-stone-500 leading-none mb-0.5">{label}</p>
      <p className="text-sm font-semibold text-stone-900 dark:text-stone-50">{value}</p>
    </div>
  )
}

function Dot({ value, avg }: { value: number; avg: number }) {
  const above = value >= avg
  return (
    <span
      className={`inline-block w-1.5 h-1.5 rounded-full ml-1 align-middle ${above ? 'bg-emerald-500' : 'bg-red-400'}`}
      title={`Media: ${avg}`}
    />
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
      className="px-4 py-3 font-medium text-xs uppercase tracking-wider cursor-pointer select-none hover:text-stone-700 dark:hover:text-stone-200 transition-colors whitespace-nowrap"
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
