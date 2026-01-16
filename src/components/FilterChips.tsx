import { Chip } from './Chip'

/** A row of chips for choosing which records a list shows. */
export function FilterChips({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: [value: string, label: string][]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <fieldset className="my-5">
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, label]) => (
          <Chip
            key={option}
            type="radio"
            name="filter"
            value={option}
            label={label}
            checked={option === value}
            onChange={() => onChange(option)}
          />
        ))}
      </div>
    </fieldset>
  )
}
