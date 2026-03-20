import type { FiltrosResponse } from '../../types/filtros'

interface FilterValues {
  nucleo: number | null
  abordagem: number | null
  decano: number | null
}

interface FilterBarProps {
  filtros: FiltrosResponse
  values: FilterValues
  onChange: (values: FilterValues) => void
}

function SelectFilter({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: number; nome: string }[]
  value: number | null
  onChange: (v: number | null) => void
}) {
  return (
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      className="rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 px-3 py-2 text-sm text-stone-900 dark:text-stone-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
    >
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.nome}
        </option>
      ))}
    </select>
  )
}

export function FilterBar({ filtros, values, onChange }: FilterBarProps) {
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <SelectFilter
        label="Todos os núcleos"
        options={filtros.nucleos}
        value={values.nucleo}
        onChange={(v) => onChange({ ...values, nucleo: v })}
      />
      <SelectFilter
        label="Todas as abordagens"
        options={filtros.abordagens}
        value={values.abordagem}
        onChange={(v) => onChange({ ...values, abordagem: v })}
      />
      <SelectFilter
        label="Todos os decanos"
        options={filtros.decanos}
        value={values.decano}
        onChange={(v) => onChange({ ...values, decano: v })}
      />
    </div>
  )
}
