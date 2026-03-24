import { memo } from 'react'
import { LineChart, Line, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '../../utils/colors'

interface Props {
  data: number[]
  color?: string
}

export const SparklineChart = memo(function SparklineChart({ data, color = CHART_COLORS.primary }: Props) {
  const chartData = data.map((v, i) => ({ i, v }))

  return (
    <ResponsiveContainer width={80} height={30}>
      <LineChart data={chartData}>
        <Line
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={1.5}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
})
