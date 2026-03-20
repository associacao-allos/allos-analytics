import type { ReactNode } from 'react'

const variants = {
  primary:
    'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  secondary:
    'bg-accent-50 text-accent-700 dark:bg-accent-100/10 dark:text-accent-300',
  muted:
    'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400',
}

interface BadgeProps {
  children: ReactNode
  variant?: keyof typeof variants
}

export function Badge({ children, variant = 'primary' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}
    >
      {children}
    </span>
  )
}
