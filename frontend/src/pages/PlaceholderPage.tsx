import { Construction } from 'lucide-react'
import { PageContainer } from '../components/ui/PageContainer'

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <PageContainer>
      <div className="flex flex-col items-center justify-center py-24 text-stone-400 dark:text-stone-500">
        <Construction className="w-12 h-12 mb-4" />
        <p className="text-lg font-medium">{title}</p>
        <p className="text-sm mt-1">Em construção</p>
      </div>
    </PageContainer>
  )
}
