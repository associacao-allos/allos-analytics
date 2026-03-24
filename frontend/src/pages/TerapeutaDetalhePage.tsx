import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarCheck, Activity, Heart, DollarSign, CreditCard, ShieldCheck, Clock, ArrowUpDown,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { PageContainer } from '../components/ui/PageContainer'
import { Badge } from '../components/ui/Badge'
import { TabBar } from '../components/ui/TabBar'
import { CapacityGauge } from '../components/ui/CapacityGauge'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { SparklineChart } from '../components/charts/SparklineChart'
import { ConsultasAreaChart } from '../components/charts/ConsultasAreaChart'
import { ConsultasHeatmap } from '../components/charts/ConsultasHeatmap'
import { OrsRadarChart } from '../components/charts/OrsRadarChart'
import { DesfechosChart } from '../components/charts/DesfechosChart'
import { ReceitaAreaChart } from '../components/charts/ReceitaAreaChart'
import { NfsDonutChart } from '../components/charts/NfsDonutChart'
import { useTerapeutaDetalhe } from '../hooks/useTerapeutaDetalhe'
import { formatCurrency, formatMonth } from '../utils/formatters'
import { CHART_COLORS } from '../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../utils/chartStyles'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'
import api from '../api/client'

const tabs = ['Visão geral', 'Consultas', 'Resultados', 'Financeiro']

export function TerapeutaDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const { data, loading } = useTerapeutaDetalhe(Number(id))
  const [activeTab, setActiveTab] = useState(tabs[0])
  const [nfsData, setNfsData] = useState<{ status: string | null; count: number }[]>([])

  useEffect(() => {
    if (!id || activeTab !== 'Financeiro') return
    api.get(`/financeiro`, { params: { terapeuta_id: id } }).then((r) => setNfsData(r.data.nfs_status)).catch(() => {})
  }, [id, activeTab])

  if (loading) {
    return (
      <PageContainer>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)}
        </div>
        <ChartSkeleton />
      </PageContainer>
    )
  }

  if (!data) {
    return (
      <PageContainer>
        <p className="text-stone-400 text-center py-12">Terapeuta não encontrado</p>
      </PageContainer>
    )
  }

  const timelineForAreaChart = data.timeline.map((t) => ({ mes: t.mes, consultas: t.consultas, receita: t.receita }))
  const fluxo = data.fluxo_pacientes

  return (
    <PageContainer>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mb-2">{data.nome}</h2>
          <div className="flex gap-2 flex-wrap">
            {data.nucleo && <Badge>{data.nucleo}</Badge>}
            {data.abordagem && <Badge variant="secondary">{data.abordagem}</Badge>}
            {data.modalidade && <Badge variant="muted">{data.modalidade}</Badge>}
          </div>
        </div>
        <CapacityGauge current={data.pacientes_ativos} max={data.pacientes_max} />
      </div>

      {/* Tabs */}
      <TabBar tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'Visão geral' && (
            <div className="space-y-6">
              {/* KPI cards - 2 rows */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="relative">
                  <KpiCard label="Consultas" value={data.consultas_total} icon={CalendarCheck} index={0} tooltip={METRIC_TOOLTIPS.consultas_total} />
                  <div className="absolute bottom-3 right-3">
                    <SparklineChart data={data.timeline.map((t) => t.consultas)} />
                  </div>
                </div>
                <KpiCard
                  label="Cons./pac./mês (anterior)"
                  value={data.consultas_por_paciente.mes_anterior}
                  format={(v) => v.toFixed(1)}
                  icon={Activity}
                  index={1}
                  secondary={`${data.consultas_por_paciente.mes_atual.toFixed(1)} (parcial)`}
                  tooltip={METRIC_TOOLTIPS.cons_pac_mes}
                />
                <div className="relative">
                  <KpiCard label="Delta ORS" value={data.delta_ors_medio ?? 0} format={(v) => (v >= 0 ? '+' : '') + v.toFixed(2)} icon={Heart} index={2} tooltip={METRIC_TOOLTIPS.delta_ors} />
                  <div className="absolute bottom-3 right-3">
                    <SparklineChart data={data.timeline.map((t) => t.ors_medio ?? 0)} color={CHART_COLORS.tertiary} />
                  </div>
                </div>
                <div className="relative">
                  <KpiCard label="Receita total" value={data.receita_total} format={formatCurrency} icon={DollarSign} index={3} tooltip={METRIC_TOOLTIPS.receita_total} />
                  <div className="absolute bottom-3 right-3">
                    <SparklineChart data={data.timeline.map((t) => t.receita)} color={CHART_COLORS.secondary} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard
                  label="% Pagamento (anterior)"
                  value={data.pct_pagamento.mes_anterior}
                  format={(v) => v.toFixed(1) + '%'}
                  icon={CreditCard}
                  index={4}
                  secondary={`${data.pct_pagamento.mes_atual.toFixed(1)}% (parcial)`}
                  secondaryWarning={data.pct_pagamento.mes_anterior < 50}
                  tooltip={METRIC_TOOLTIPS.pct_pagamento}
                />
                <KpiCard
                  label="Consolidados"
                  value={data.pacientes_consolidados}
                  icon={ShieldCheck}
                  index={5}
                  secondary={`${data.pct_consolidados.toFixed(1)}% dos ativos`}
                  tooltip={METRIC_TOOLTIPS.consolidados}
                />
                <KpiCard
                  label="Tempo 1ª sessão"
                  value={data.tempo_primeira_sessao_dias ?? 0}
                  format={(v) => v > 0 ? v.toFixed(1) + 'd' : '—'}
                  icon={Clock}
                  index={6}
                  tooltip={METRIC_TOOLTIPS.tempo_primeira_sessao}
                />
              </div>

              {/* Fluxo de pacientes */}
              <div className={CARD_CLASS}>
                <div className="flex items-center gap-2 mb-4">
                  <ArrowUpDown className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400">Fluxo de pacientes</h3>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {([
                    { key: 'dois_meses_atras' as const, label: '2 meses atrás' },
                    { key: 'mes_anterior' as const, label: 'Mês anterior' },
                    { key: 'mes_atual' as const, label: 'Mês atual (parcial)' },
                  ]).map(({ key, label }) => {
                    const m = fluxo[key]
                    return (
                      <div key={key} className="text-center">
                        <p className="text-xs text-stone-400 mb-2">{label}</p>
                        <div className="flex justify-center gap-3 text-sm">
                          <span className="text-emerald-600">+{m.entradas}</span>
                          <span className="text-amber-600">-{m.altas} alta</span>
                          <span className="text-red-500">-{m.desistencias} desist.</span>
                        </div>
                        <p className={`text-lg font-bold font-mono mt-1 ${m.saldo >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          saldo: {m.saldo >= 0 ? '+' : ''}{m.saldo}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'Consultas' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ConsultasAreaChart data={timelineForAreaChart} />
              <ConsultasHeatmap data={data.timeline} />
            </div>
          )}

          {activeTab === 'Resultados' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <OrsRadarChart data={data.ors_dimensoes} />
              <div className={CARD_CLASS}>
                <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
                  Evolução ORS
                </h3>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={data.timeline}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
                    <XAxis dataKey="mes" tickFormatter={formatMonth} tick={TICK_STYLE} />
                    <YAxis domain={[0, 10]} tick={TICK_STYLE} />
                    <Tooltip labelFormatter={(l) => formatMonth(String(l))} contentStyle={TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="ors_medio" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} name="ORS médio" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <DesfechosChart data={data.desfechos} />
            </div>
          )}

          {activeTab === 'Financeiro' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ReceitaAreaChart data={data.timeline} />
              <NfsDonutChart data={nfsData} />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </PageContainer>
  )
}
