import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageContainer } from '../components/ui/PageContainer'
import { FilterBar } from '../components/ui/FilterBar'
import { TableSkeleton } from '../components/ui/TableSkeleton'
import { TerapeutasTable } from '../components/tables/TerapeutasTable'
import { useFiltros } from '../hooks/useFiltros'
import { useTerapeutasFiltered } from '../hooks/useTerapeutasFiltered'

export function TerapeutasPage() {
  const navigate = useNavigate()
  const { filtros } = useFiltros()
  const [filters, setFilters] = useState({ nucleo: null as number | null, abordagem: null as number | null, decano: null as number | null })
  const { data, loading } = useTerapeutasFiltered(filters)

  return (
    <PageContainer>
      {filtros && (
        <FilterBar filtros={filtros} values={filters} onChange={setFilters} />
      )}

      {loading ? (
        <TableSkeleton />
      ) : (
        <TerapeutasTable data={data} onRowClick={(id) => navigate(`/terapeutas/${id}`)} />
      )}
    </PageContainer>
  )
}
