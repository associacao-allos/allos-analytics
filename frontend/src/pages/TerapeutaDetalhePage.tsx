import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarCheck, Activity, Heart, DollarSign,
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
import { CompetenciasRadarChart } from '../components/charts/CompetenciasRadarChart'
import { DesfechosChart } from '../components/charts/DesfechosChart'
import { ReceitaAreaChart } from '../components/charts/ReceitaAreaChart'
import { NfsDonutChart } from '../components/charts/NfsDonutChart'
import { useTerapeutaDetalhe } from '../hooks/useTerapeutaDetalhe'
import { formatCurrency, formatMonth } from '../utils/formatters'
import { CHART_COLORS } from '../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../utils/chartStyles'
import api from '../api/client'
import type { CompetenciasResponse } from '../types/competencias'

const tabs = ['Visão geral', 'Consultas', 'Resultados', 'Competências', 'Financeiro']

export function TerapeutaDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const { data, loading } = useTerapeutaDetalhe(Number(id))
  const [activeTab, setActiveTab] = useState(tabs[0])
  const [compData, setCompData] = useState<CompetenciasResponse | null>(null)
  const [nfsData, setNfsData] = useState<{ status: string | null; count: number }[]>([])

  useEffect(() => {
    if (!id) return
    api.get<CompetenciasResponse>(`/competencias/${id}`).then((r) => setCompData(r.data)).catch(() => {})
    api.get(`/financeiro`, { params: { terapeuta_id: id } }).then((r) => setNfsData(r.data.nfs_status)).catch(() => {})
  }, [id])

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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="relative">
                <KpiCard label="Consultas" value={data.consultas_total} icon={CalendarCheck} index={0} />
                <div className="absolute bottom-3 right-3">
                  <SparklineChart data={data.timeline.map((t) => t.consultas)} />
                </div>
              </div>
              <div className="relative">
                <KpiCard label="Cons./pac./mês" value={data.consultas_por_paciente_mes} format={(v) => v.toFixed(1)} icon={Activity} index={1} />
              </div>
              <div className="relative">
                <KpiCard label="Delta ORS" value={data.delta_ors_medio ?? 0} format={(v) => (v >= 0 ? '+' : '') + v.toFixed(2)} icon={Heart} index={2} />
                <div className="absolute bottom-3 right-3">
                  <SparklineChart data={data.timeline.map((t) => t.ors_medio ?? 0)} color={CHART_COLORS.tertiary} />
                </div>
              </div>
              <div className="relative">
                <KpiCard label="Receita total" value={data.receita_total} format={formatCurrency} icon={DollarSign} index={3} />
                <div className="absolute bottom-3 right-3">
                  <SparklineChart data={data.timeline.map((t) => t.receita)} color={CHART_COLORS.secondary} />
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

          {activeTab === 'Competências' && (
            <div>
              {compData ? (
                <CompetenciasRadarChart scores={compData.scores} mediaGeral={compData.media_geral} />
              ) : (
                <ChartSkeleton />
              )}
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
