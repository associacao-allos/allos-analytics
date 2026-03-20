import { Skeleton } from '../ui/Skeleton'

export function ChartSkeleton() {
  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-6">
      <Skeleton className="h-4 w-48 mb-4" />
      <Skeleton className="h-[280px] w-full" />
    </div>
  )
}
