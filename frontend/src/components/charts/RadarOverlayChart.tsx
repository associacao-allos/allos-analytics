import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'
import { TOOLTIP_STYLE, CARD_CLASS } from '../../utils/chartStyles'
import type { GrupoComparativo } from '../../types/comparativo'
import type { Competencias } from '../../types/terapeuta'

interface Props {
  grupos: GrupoComparativo[]
}

const compLabels: Record<keyof Competencias, string> = {
  estagio_mudanca: 'Est. Mud.',
  estrutura: 'Estrutura',
  encerramento: 'Encerr.',
  acolhimento: 'Acolhim.',
  seguranca_terapeuta: 'Seg. Ter.',
  seguranca_metodo: 'Seg. Mét.',
  aprofundar: 'Aprof.',
  hipoteses: 'Hipót.',
  interpretacao: 'Interpr.',
  frase_timing: 'Fr./Timing',
  corpo_setting: 'Corp./Set.',
  insight_potencia: 'Ins./Pot.',
}

export function RadarOverlayChart({ grupos }: Props) {
  const keys = Object.keys(compLabels) as (keyof Competencias)[]

  const chartData = keys.map((key) => {
    const point: Record<string, string | number> = { subject: compLabels[key] }
    grupos.forEach((g) => {
      point[g.grupo] = g.competencias_medias[key] ?? 0
    })
    return point
  })

  return (
    <div className={CARD_CLASS}>
      <h3 className="text-sm font-medium text-stone-500 dark:text-stone-400 mb-4">
        Competências — comparativo
      </h3>
      <ResponsiveContainer width="100%" height={380}>
        <RadarChart data={chartData}>
          <PolarGrid className="stroke-stone-200 dark:stroke-stone-700" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#78716c', fontSize: 9 }} />
          <PolarRadiusAxis tick={{ fill: '#78716c', fontSize: 10 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          {grupos.map((g, i) => (
            <Radar
              key={g.grupo}
              dataKey={g.grupo}
              stroke={CHART_COLORS.series[i % CHART_COLORS.series.length]}
              fill={CHART_COLORS.series[i % CHART_COLORS.series.length]}
              fillOpacity={0.05}
              strokeWidth={1.5}
              name={g.grupo}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
