interface CapacityGaugeProps {
  current: number
  max: number | null
}

export function CapacityGauge({ current, max }: CapacityGaugeProps) {
  if (!max) return null
  const pct = Math.min((current / max) * 100, 100)
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  const color =
    pct > 95
      ? 'text-red-500 stroke-red-500'
      : pct > 80
        ? 'text-amber-500 stroke-amber-500'
        : 'text-emerald-500 stroke-emerald-500'

  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          className="stroke-stone-200 dark:stroke-stone-700"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`transition-all duration-500 ${color}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-mono font-bold text-stone-900 dark:text-stone-50">
          {current}/{max}
        </span>
      </div>
    </div>
  )
}
