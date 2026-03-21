import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { DollarSign, TrendingUp, Receipt, CreditCard } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { KpiCard } from '../components/cards/KpiCard'
import { KpiCardSkeleton } from '../components/cards/KpiCardSkeleton'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { NfsDonutChart } from '../components/charts/NfsDonutChart'
import { useFinanceiro } from '../hooks/useFinanceiro'
import { formatCurrency, formatMonth } from '../utils/formatters'
import { CHART_COLORS } from '../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS, TICK_STYLE } from '../utils/chartStyles'
import { METRIC_TOOLTIPS } from '../utils/metricTooltips'

export function FinanceiroPage() {
  const { data, topTerapeutas, loading } = useFinanceiro()

  if (loading) {
    return (
      <PageContainer>
        <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-4">Financeiro</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <KpiCardSkeleton key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </PageContainer>
    )
  }

  if (!data) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-24 text-stone-400 dark:text-stone-500">
          <DollarSign className="w-12 h-12 mb-4" />
          <p className="text-lg font-medium">Sem dados financeiros</p>
          <p className="text-sm mt-1">Nenhum pagamento registrado</p>
        </div>
      </PageContainer>
    )
  }

  const topData = topTerapeutas.map((t) => ({
    nome: t.nome.split(' ').slice(0, 2).join(' '),
    receita: t.receita,
  }))

  return (
    <PageContainer>
      <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-6">Financeiro</h2>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <KpiCard
          label="Receita total"
          value={data.receita_total}
          format={formatCurrency}
          icon={DollarSign}
          index={0}
          tooltip={METRIC_TOOLTIPS.receita_total}
        />
        <KpiCard
          label="Receita mês atual"
          value={data.receita_mes_atual}
          format={formatCurrency}
          icon={TrendingUp}
          index={1}
          tooltip={METRIC_TOOLTIPS.receita_mes}
        />
        <KpiCard
          label="Ticket médio"
          value={data.ticket_medio ?? 0}
          format={formatCurrency}
          icon={CreditCard}
          index={2}
          tooltip={METRIC_TOOLTIPS.ticket_medio}
        />
        <KpiCard
          label="Pagamentos"
          value={data.trend.reduce((acc, t) => acc + t.n_pagamentos, 0)}
          icon={Receipt}
          index={3}
          tooltip={METRIC_TOOLTIPS.pagamentos_total}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Receita mensal AreaChart */}
        <motion.div
          className={CARD_CLASS}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">Receita mensal</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.trend}>
              <defs>
                <linearGradient id="colorReceitaGlobal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.2} />
                  <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
              <XAxis dataKey="mes" tickFormatter={formatMonth} tick={TICK_STYLE} />
              <YAxis tickFormatter={(v) => formatCurrency(v)} tick={TICK_STYLE} />
              <Tooltip
                labelFormatter={(l) => formatMonth(String(l))}
                formatter={(v) => [formatCurrency(Number(v)), 'Receita']}
                contentStyle={TOOLTIP_STYLE}
              />
              <Area
                type="monotone"
                dataKey="receita"
                stroke={CHART_COLORS.secondary}
                fillOpacity={1}
                fill="url(#colorReceitaGlobal)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Top terapeutas horizontal bar */}
        <motion.div
          className={CARD_CLASS}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
            Top terapeutas por receita
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" className="stroke-stone-200 dark:stroke-stone-700" />
              <XAxis
                type="number"
                tickFormatter={(v) => formatCurrency(v)}
                tick={TICK_STYLE}
              />
              <YAxis
                dataKey="nome"
                type="category"
                width={120}
                tick={{ fill: '#78716c', fontSize: 11 }}
              />
              <Tooltip
                formatter={(v) => [formatCurrency(Number(v)), 'Receita']}
                contentStyle={TOOLTIP_STYLE}
              />
              <Bar
                dataKey="receita"
                fill={CHART_COLORS.primary}
                radius={[0, 4, 4, 0]}
                name="Receita"
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* NFS Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <NfsDonutChart data={data.nfs_status} />
        </motion.div>
      </div>
    </PageContainer>
  )
}
