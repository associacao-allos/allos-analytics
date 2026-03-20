import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Legend, Tooltip,
} from 'recharts'
import { Award, Trophy } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'
import { ChartSkeleton } from '../components/charts/ChartSkeleton'
import { useCompetencias } from '../hooks/useCompetencias'
import { CHART_COLORS } from '../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS } from '../utils/chartStyles'
import type { Competencias } from '../types/terapeuta'

const DIMENSION_LABELS: Record<keyof Competencias, string> = {
  estagio_mudanca: 'Est. Mudança',
  estrutura: 'Estrutura',
  encerramento: 'Encerramento',
  acolhimento: 'Acolhimento',
  seguranca_terapeuta: 'Seg. Terap.',
  seguranca_metodo: 'Seg. Método',
  aprofundar: 'Aprofundar',
  hipoteses: 'Hipóteses',
  interpretacao: 'Interpretação',
  frase_timing: 'Frase/Timing',
  corpo_setting: 'Corpo/Setting',
  insight_potencia: 'Insight/Pot.',
}

const DIMENSIONS = Object.keys(DIMENSION_LABELS) as (keyof Competencias)[]

export function CompetenciasPage() {
  const { data, loading } = useCompetencias()
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const toggleTerapeuta = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    )
  }

  // Radar chart data for selected terapeutas
  const radarData = useMemo(() => {
    if (!data) return []
    const selected = data.terapeutas.filter((t) => selectedIds.includes(t.associado_id))
    return DIMENSIONS.map((dim) => {
      const entry: Record<string, string | number> = {
        subject: DIMENSION_LABELS[dim],
        media: data.media_geral[dim] ?? 0,
      }
      selected.forEach((t) => {
        const shortName = t.nome.split(' ').slice(0, 2).join(' ')
        entry[shortName] = t.scores[dim] ?? 0
      })
      return entry
    })
  }, [data, selectedIds])

  const selectedNames = useMemo(() => {
    if (!data) return []
    return data.terapeutas
      .filter((t) => selectedIds.includes(t.associado_id))
      .map((t) => t.nome.split(' ').slice(0, 2).join(' '))
  }, [data, selectedIds])

  if (loading) {
    return (
      <PageContainer>
        <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-4">Competências</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </PageContainer>
    )
  }

  if (!data || data.terapeutas.length === 0) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-24 text-stone-400 dark:text-stone-500">
          <Award className="w-12 h-12 mb-4" />
          <p className="text-lg font-medium">Sem dados de competências</p>
          <p className="text-sm mt-1">Nenhuma avaliação registrada</p>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50 mb-6">Competências</h2>

      {/* Heatmap */}
      <motion.div
        className={`${CARD_CLASS} mb-6 overflow-x-auto`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
          Heatmap — Terapeutas × Dimensões
        </h3>
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="text-left py-2 px-2 text-stone-500 dark:text-stone-400 font-medium sticky left-0 bg-white dark:bg-stone-900 min-w-[140px]">
                Terapeuta
              </th>
              {DIMENSIONS.map((d) => (
                <th
                  key={d}
                  className="py-2 px-1 text-stone-500 dark:text-stone-400 font-medium text-center whitespace-nowrap"
                >
                  {DIMENSION_LABELS[d]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {data.terapeutas.map((t, i) => (
              <motion.tr
                key={t.associado_id}
                className="hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => toggleTerapeuta(t.associado_id)}
              >
                <td className="py-2 px-2 font-medium text-stone-700 dark:text-stone-300 sticky left-0 bg-white dark:bg-stone-900">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-3 h-3 rounded-full border-2 flex-shrink-0 transition ${
                        selectedIds.includes(t.associado_id)
                          ? 'bg-primary-500 border-primary-500'
                          : 'border-stone-300 dark:border-stone-600'
                      }`}
                    />
                    {t.nome.split(' ').slice(0, 2).join(' ')}
                  </div>
                </td>
                {DIMENSIONS.map((d) => {
                  const val = t.scores[d]
                  return (
                    <td key={d} className="py-2 px-1 text-center">
                      <span
                        className="inline-block w-8 h-8 rounded-md text-[11px] font-mono font-medium leading-8"
                        style={{
                          backgroundColor: getHeatColor(val),
                          color: val != null && val >= 4 ? '#fff' : '#1c1917',
                        }}
                      >
                        {val != null ? val.toFixed(1) : '—'}
                      </span>
                    </td>
                  )
                })}
              </motion.tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-stone-400 dark:text-stone-500 mt-3">
          Clique nos terapeutas para selecionar (máx. 4) e comparar no radar abaixo
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Radar overlay */}
        <motion.div
          className={CARD_CLASS}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
            Radar — Comparativo {selectedNames.length === 0 && '(selecione terapeutas acima)'}
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={radarData}>
              <PolarGrid className="stroke-stone-200 dark:stroke-stone-700" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 10 }} />
              <PolarRadiusAxis tick={{ fill: '#78716c', fontSize: 10 }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Radar
                dataKey="media"
                stroke={CHART_COLORS.muted}
                fill="none"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                name="Média geral"
              />
              {selectedNames.map((name, i) => (
                <Radar
                  key={name}
                  dataKey={name}
                  stroke={CHART_COLORS.series[i % CHART_COLORS.series.length]}
                  fill={CHART_COLORS.series[i % CHART_COLORS.series.length]}
                  fillOpacity={0.1}
                  strokeWidth={2}
                  name={name}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Rankings */}
        <motion.div
          className={`${CARD_CLASS} overflow-y-auto max-h-[440px]`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
            Rankings — Top 5 por dimensão
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {DIMENSIONS.map((d) => (
              <div key={d}>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">{DIMENSION_LABELS[d]}</p>
                <ol className="space-y-0.5">
                  {(data.rankings[d] || []).map((item, i) => (
                    <li key={item.nome} className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                      <span className="flex-shrink-0 w-4 text-right font-mono">
                        {i === 0 ? <Trophy className="w-3 h-3 text-amber-500 inline" /> : `${i + 1}.`}
                      </span>
                      <span className="truncate">{item.nome.split(' ').slice(0, 2).join(' ')}</span>
                      <span className="font-mono ml-auto">{item.score.toFixed(1)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </PageContainer>
  )
}

function getHeatColor(value: number | null): string {
  if (value == null) return '#e7e5e4'
  const max = 5
  const ratio = Math.min(value / max, 1)
  if (ratio < 0.4) return '#fca5a5' // red-300
  if (ratio < 0.6) return '#fde68a' // amber-200
  if (ratio < 0.8) return '#6ee7b7' // emerald-300
  return '#0d9488' // primary
}
