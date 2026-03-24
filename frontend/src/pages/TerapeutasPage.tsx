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
  const [showSemPacientes, setShowSemPacientes] = useState(false)
  const { data, loading } = useTerapeutasFiltered({
    ...filters,
    min_pacientes: showSemPacientes ? 0 : 1,
  })

  return (
    <PageContainer>
      {filtros && (
        <FilterBar filtros={filtros} values={filters} onChange={setFilters} />
      )}

      <div className="flex items-center gap-2 mb-4">
        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showSemPacientes}
            onChange={(e) => setShowSemPacientes(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          Mostrar terapeutas sem pacientes
        </label>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <TerapeutasTable data={data} onRowClick={(id) => navigate(`/terapeutas/${id}`)} />
      )}
    </PageContainer>
  )
}
