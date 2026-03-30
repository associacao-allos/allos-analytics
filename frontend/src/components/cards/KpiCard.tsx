import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { InfoTooltip } from '../ui/InfoTooltip'

interface KpiCardProps {
  label: string
  value: number
  format?: (v: number) => string
  icon: LucideIcon
  index: number
  secondary?: string
  secondaryWarning?: boolean
  tooltip?: string
}

function useCountUp(target: number, duration = 800) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCurrent(target * eased)
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])

  return current
}

export function KpiCard({ label, value, format, icon: Icon, index, secondary, secondaryWarning, tooltip }: KpiCardProps) {
  const animated = useCountUp(value)
  const display = format ? format(animated) : Math.round(animated).toLocaleString('pt-BR')

  return (
    <motion.div
      className="rounded-2xl border border-stone-200 dark:border-stone-700/60 bg-white dark:bg-stone-900/80 p-4 sm:p-5 hover:shadow-md transition-all duration-200"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <div className="flex items-start justify-between mb-2 sm:mb-3">
        <span className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 leading-tight">
          {label}
          {tooltip && <InfoTooltip text={tooltip} />}
        </span>
        <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-primary-500 dark:text-primary-400 shrink-0 ml-2" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
        {display}
      </p>
      {secondary && (
        <p className={`text-[11px] sm:text-xs mt-1 leading-snug ${secondaryWarning ? 'text-red-500' : 'text-stone-400 dark:text-stone-500'}`}>
          {secondary}
        </p>
      )}
    </motion.div>
  )
}
