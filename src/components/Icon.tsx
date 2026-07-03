/** Outlines, with an optional shape behind them that is filled with a light tint. */
const icons = {
  dashboard: {
    line: 'M4.9 18.5a9 9 0 1 1 14.2 0zM12 14.5l3.5-5M8 14.5h8',
    tint: 'M4.9 18.5a9 9 0 1 1 14.2 0z',
  },
  checks: {
    line: 'M8.5 4.5h-2a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2h-2M9.5 3h5a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8.5 13.5l2.5 2.5 4.5-5',
    tint: 'M6.5 4.5h11a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z',
  },
  issues: {
    line: 'M10.3 4.4 2.9 17.2a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0zM12 9.5v4M12 16.8v.01',
    tint: 'M10.3 4.4 2.9 17.2a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z',
  },
  reminders: {
    line: 'M18 9A6 6 0 0 0 6 9c0 4.5-1.5 6-2.2 6.8-.4.5-.1 1.2.6 1.2h15.2c.7 0 1-.7.6-1.2C19.5 15 18 13.5 18 9zM10 20.5a2.3 2.3 0 0 0 4 0',
    tint: 'M18 9A6 6 0 0 0 6 9c0 4.5-1.5 6-2.2 6.8-.4.5-.1 1.2.6 1.2h15.2c.7 0 1-.7.6-1.2C19.5 15 18 13.5 18 9z',
  },
  history: {
    line: 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.4M3.5 4v4.4h4.4M12 7.5V12l3 2',
    tint: 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0z',
  },
  vehicles: {
    line: 'M5 11l1.7-4.6A2 2 0 0 1 8.6 5h6.8a2 2 0 0 1 1.9 1.4L19 11M5 11h14a2 2 0 0 1 2 2v4H3v-4a2 2 0 0 1 2-2zM5.5 17v2M18.5 17v2M7 14v.01M17 14v.01',
    tint: 'M5 11h14a2 2 0 0 1 2 2v4H3v-4a2 2 0 0 1 2-2z',
  },
  file: { line: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', tint: 'M6 3h8l4 4v14H6z' },
  chevron: { line: 'M10 8l4 4-4 4', tint: undefined },
  settings: { line: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', tint: undefined },
}

export type IconName = keyof typeof icons

export function Icon({ name }: { name: IconName }) {
  const { line, tint } = icons[name]
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {tint && <path d={tint} fill="currentColor" fillOpacity={0.15} stroke="none" />}
      <path d={line} />
    </svg>
  )
}
