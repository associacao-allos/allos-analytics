import { Info } from 'lucide-react'

interface InfoTooltipProps {
  text: string
}

export function InfoTooltip({ text }: InfoTooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex items-center ml-1">
      <Info className="w-3.5 h-3.5 text-stone-400 cursor-help" />
      <span className="invisible group-hover/tooltip:visible absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 bg-stone-900 text-white text-xs rounded px-2 py-1 max-w-xs w-max shadow-lg z-50 pointer-events-none">
        {text}
      </span>
    </span>
  )
}
