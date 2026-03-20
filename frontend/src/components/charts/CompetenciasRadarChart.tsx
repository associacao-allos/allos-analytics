import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS } from '../../utils/chartStyles'
import type { Competencias } from '../../types/terapeuta'

interface Props {
  scores: Competencias
  mediaGeral: Competencias
  title?: string
}

const labels: Record<keyof Competencias, string> = {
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

export function CompetenciasRadarChart({ scores, mediaGeral, title = 'Competências — 12 dimensões' }: Props) {
  const chartData = (Object.keys(labels) as (keyof Competencias)[]).map((key) => ({
    subject: labels[key],
    terapeuta: scores[key] ?? 0,
    media: mediaGeral[key] ?? 0,
  }))

  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={350}>
        <RadarChart data={chartData}>
          <PolarGrid className="stroke-stone-200 dark:stroke-stone-700" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 10 }} />
          <PolarRadiusAxis tick={{ fill: '#78716c', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Radar
            dataKey="terapeuta"
            stroke={CHART_COLORS.primary}
            fill={CHART_COLORS.primary}
            fillOpacity={0.2}
            strokeWidth={2}
            name="Terapeuta"
          />
          <Radar
            dataKey="media"
            stroke={CHART_COLORS.muted}
            fill="none"
            strokeWidth={1.5}
            strokeDasharray="5 5"
            name="Média geral"
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
