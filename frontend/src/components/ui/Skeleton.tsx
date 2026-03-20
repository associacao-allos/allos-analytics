export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-lg bg-stone-200 dark:bg-stone-800 ${className}`} />
  )
}
