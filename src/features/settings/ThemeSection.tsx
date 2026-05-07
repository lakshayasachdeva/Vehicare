import { useState } from 'react'
import { Chip } from '../../components/Chip'
import { getTheme, setTheme, type Theme } from './theme'

const themes: [Theme, string][] = [
  ['system', 'Same as device'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

export function ThemeSection() {
  const [theme, choose] = useState(getTheme)

  return (
    <fieldset className="rounded-xl border border-line bg-surface p-5">
      <legend className="float-left mb-3 text-lg font-semibold">Theme</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {themes.map(([value, label]) => (
          <Chip
            key={value}
            type="radio"
            name="theme"
            value={value}
            label={label}
            checked={value === theme}
            onChange={() => {
              setTheme(value)
              choose(value)
            }}
          />
        ))}
      </div>
    </fieldset>
  )
}
