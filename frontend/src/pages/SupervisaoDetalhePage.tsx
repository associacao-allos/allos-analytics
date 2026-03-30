import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Users, Activity, DollarSign, TrendingUp, ArrowUpDown, UserPlus, UserCheck } from 'lucide-react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { TableSkeleton } from '../components/ui/TableSkeleton'
import { Badge } from '../components/ui/Badge'
import { useSupervisionPacientes } from '../hooks/useSupervision'
import { formatPercent } from '../utils/formatters'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../utils/chartStyles'
import { CHART_COLORS } from '../utils/colors'
import type { SupervisaoPaciente } from '../types/supervisao'

type SortKey = 'nome' | 'meses' | 'realizadas' | 'comparecimento' | 'pgto' | 'inadimpl' | 'ors' | 'ultima' | 'alerta'

function getSortValue(p: SupervisaoPaciente, key: SortKey): number | string {
  switch (key) {
    case 'nome': return p.nome_abreviado.toLowerCase()
    case 'meses': return p.meses_vinculo
    case 'realizadas': return p.consultas_realizadas
    case 'comparecimento': return p.taxa_comparecimento ?? -1
    case 'pgto': return p.meses_com_pagamento ?? -1
    case 'inadimpl': return p.meses_inadimplente ?? -1
    case 'ors': return p.delta_ors ?? -999
    case 'ultima': return p.ultima_sessao ?? ''
    case 'alerta': return p.is_alerta ? 1 : 0
  }
}

function formatDate(iso: string): string {
  const [, m, d] = iso.split('-')
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${parseInt(d)}/${meses[parseInt(m) - 1]}`
}

function formatMonth(ym: string): string {
  const [, m] = ym.split('-')
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return meses[parseInt(m) - 1] ?? ym
}

export function SupervisaoDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, loading } = useSupervisionPacientes(Number(id))
  const [sortKey, setSortKey] = useState<SortKey>('alerta')
  const [sortAsc, setSortAsc] = useState(false)
  const [showOnlyAlerts, setShowOnlyAlerts] = useState(false)

  const sorted = useMemo(() => {
    if (!data) return []
    let list = [...data.pacientes]
    if (showOnlyAlerts) list = list.filter(p => p.is_alerta)
    list.sort((a, b) => {
      const va = getSortValue(a, sortKey)
      const vb = getSortValue(b, sortKey)
      if (va < vb) return sortAsc ? -1 : 1
      if (va > vb) return sortAsc ? 1 : -1
      // Secondary sort: inadimplência desc
      if (sortKey === 'alerta') {
        const ia = a.meses_inadimplente ?? -1
        const ib = b.meses_inadimplente ?? -1
        return ib - ia
      }
      return 0
    })
    return list
  }, [data, sortKey, sortAsc, showOnlyAlerts])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc)
    else { setSortKey(key); setSortAsc(false) }
  }

  if (loading) {
    return (
      <PageContainer>
        <div className="mb-6"><KpiCardSkeleton /></div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {Array.from({ length: 6 }).map((_, i) => <KpiCardSkeleton key={i} />)}
        </div>
        <TableSkeleton />
      </PageContainer>
    )
  }

  if (!data) return null

  const { terapeuta, resumo, pacientes, timeline } = data
  const r = resumo
  const alertCount = pacientes.filter(p => p.is_alerta).length

  return (
    <PageContainer>
      {/* Back button */}
      <button
        onClick={() => navigate('/supervisao')}
        className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar para supervisão
      </button>

      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
          {terapeuta.nome}
        </h2>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
        <KpiCard
          label="Pacientes ativos"
          value={r.pacientes_ativos}
          icon={Users}
          index={0}
          tooltip={METRIC_TOOLTIPS.pacientes_ativos}
        />
        <KpiCard
          label="Cons./pac./mês"
          value={r.consultas_por_paciente_mes.mes_anterior}
          format={(v) => v.toFixed(1)}
          icon={Activity}
          index={1}
          secondary={`Atual: ${r.consultas_por_paciente_mes.mes_atual} (parcial) · 2m: ${r.consultas_por_paciente_mes.dois_meses_atras}`}
          tooltip={METRIC_TOOLTIPS.cons_pac_mes}
        />
        <KpiCard
          label="% Pagamento (anterior)"
          value={r.pct_pagamento.mes_anterior}
          format={(v) => formatPercent(v)}
          icon={DollarSign}
          index={2}
          secondary={`${r.pct_pagamento.mes_atual.toFixed(1)}% (parcial)`}
          secondaryWarning={r.pct_pagamento.mes_anterior < 50}
          tooltip={METRIC_TOOLTIPS.pct_pagamento}
        />
        <KpiCard
          label="ORS Δ médio"
          value={r.delta_ors_medio ?? 0}
          format={(v) => (r.delta_ors_medio !== null ? (v > 0 ? '+' : '') + v.toFixed(1) : '—')}
          icon={TrendingUp}
          index={3}
          tooltip={METRIC_TOOLTIPS.delta_ors}
        />
        <KpiCard
          label="Fluxo do mês"
          value={r.fluxo_mes.saldo}
          format={(v) => {
            const s = Math.round(v)
            return s > 0 ? `+${s}` : `${s}`
          }}
          icon={UserPlus}
          index={4}
          secondary={`+${r.fluxo_mes.entradas} entr. / -${r.fluxo_mes.altas} alt. / -${r.fluxo_mes.desistencias} des.`}
          tooltip={METRIC_TOOLTIPS.fluxo_pacientes}
        />
        <KpiCard
          label="Consolidados"
          value={r.pacientes_consolidados}
          icon={UserCheck}
          index={5}
          secondary={`${r.pct_consolidados}% dos pacientes`}
          tooltip={METRIC_TOOLTIPS.consolidados}
        />
      </div>

      {/* Timeline chart — only show with 2+ months */}
      {timeline.length >= 2 && (
        <motion.div
          className={`${CARD_CLASS} mb-6`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
            Evolucao ({timeline.length} meses)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={timeline} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#44403c" opacity={0.2} />
              <XAxis dataKey="mes" tickFormatter={formatMonth} tick={TICK_STYLE} />
              <YAxis tick={TICK_STYLE} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, name: unknown) => [
                  String(value),
                  name === 'consultas_realizadas' ? 'Consultas realizadas' : 'Pacientes pagaram',
                ]}
                labelFormatter={(label: unknown) => formatMonth(String(label))}
              />
              <Bar dataKey="consultas_realizadas" name="consultas_realizadas" fill={CHART_COLORS.primary} radius={[3, 3, 0, 0]} />
              <Bar dataKey="pacientes_pagaram" name="pacientes_pagaram" fill={CHART_COLORS.secondary} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: CHART_COLORS.primary }} />
              Consultas realizadas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: CHART_COLORS.secondary }} />
              Pacientes pagaram
            </span>
          </div>
        </motion.div>
      )}

      {/* Patients table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center justify-between mb-4 gap-2">
          <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-50 truncate">
            {pacientes.length} paciente{pacientes.length !== 1 ? 's' : ''}
          </h3>
          {alertCount > 0 && (
            <button
              onClick={() => setShowOnlyAlerts(!showOnlyAlerts)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                showOnlyAlerts
                  ? 'bg-red-100 border-red-300 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400'
                  : 'bg-stone-100 border-stone-200 text-stone-600 dark:bg-stone-800 dark:border-stone-700 dark:text-stone-400'
              }`}
            >
              {showOnlyAlerts ? `Mostrando ${alertCount} em alerta` : `Filtrar alertas (${alertCount})`}
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 dark:border-stone-800 text-left text-stone-500 dark:text-stone-400">
                  <Th label="Paciente" sortKey="nome" current={sortKey} onSort={toggleSort} />
                  <Th label="Meses" sortKey="meses" current={sortKey} onSort={toggleSort} />
                  <Th label="Sess. realiz." sortKey="realizadas" current={sortKey} onSort={toggleSort} />
                  <Th label="Comparec." sortKey="comparecimento" current={sortKey} onSort={toggleSort} />
                  <Th label="Pgto meses" sortKey="pgto" current={sortKey} onSort={toggleSort} />
                  <Th label="Inadimpl." sortKey="inadimpl" current={sortKey} onSort={toggleSort} />
                  <Th label="ORS Δ" sortKey="ors" current={sortKey} onSort={toggleSort} />
                  <Th label="Última sessão" sortKey="ultima" current={sortKey} onSort={toggleSort} />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {sorted.map((p, i) => (
                  <tr
                    key={i}
                    className={
                      p.is_alerta
                        ? 'bg-red-50/60 dark:bg-red-950/20'
                        : 'hover:bg-stone-50 dark:hover:bg-stone-800/50'
                    }
                  >
                    <td className="px-4 py-3 font-medium text-stone-900 dark:text-stone-50">
                      {p.nome_abreviado}
                    </td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300 font-mono text-xs">
                      {p.meses_vinculo}
                    </td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300 font-mono text-xs">
                      {p.consultas_realizadas}
                    </td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300 text-xs">
                      {p.consultas_registradas > 0 ? (
                        <>
                          <span className="font-mono">{p.consultas_realizadas}/{p.consultas_registradas}</span>
                          <span className="text-stone-400 ml-1">({p.taxa_comparecimento?.toFixed(0)}%)</span>
                        </>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {p.is_captacao_publica ? (
                        <Badge variant="secondary">Público</Badge>
                      ) : (
                        <span className="text-stone-700 dark:text-stone-300 font-mono text-xs">{p.meses_com_pagamento}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {p.is_captacao_publica ? (
                        <span className="text-stone-400">—</span>
                      ) : (
                        <span className={`font-mono text-xs ${
                          (p.meses_inadimplente ?? 0) === 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {p.meses_inadimplente}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {p.delta_ors !== null ? (
                        <span className={`font-mono text-xs ${
                          p.delta_ors >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {p.delta_ors > 0 ? '+' : ''}{p.delta_ors}
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-stone-700 dark:text-stone-300 text-xs">
                      {p.ultima_sessao ? formatDate(p.ultima_sessao) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="px-4 py-3 border-t border-stone-100 dark:border-stone-800 flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="w-3 h-3 rounded-sm bg-red-100 dark:bg-red-950/40 border border-red-200 dark:border-red-900" />
            Atenção: inadimplência ≥ 3 meses ou ORS negativo
          </div>
        </div>
      </motion.div>
    </PageContainer>
  )
}

function Th({ label, sortKey, current, onSort }: {
  label: string
  sortKey: SortKey
  current: SortKey
  onSort: (k: SortKey) => void
}) {
  const active = current === sortKey
  return (
    <th
      className="px-4 py-3 font-medium text-xs uppercase tracking-wider cursor-pointer select-none hover:text-stone-700 dark:hover:text-stone-200 transition-colors whitespace-nowrap"
      onClick={() => onSort(sortKey)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <ArrowUpDown className={`w-3 h-3 ${active ? 'text-primary-500' : 'text-stone-300 dark:text-stone-600'}`} />
      </span>
    </th>
  )
}
