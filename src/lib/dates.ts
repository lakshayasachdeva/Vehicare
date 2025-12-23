import type { LocalDate } from '../db/types'

/** Today on the user's calendar. toISOString would give the UTC date instead. */
export function today(): LocalDate {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function formatDate(date: LocalDate): string {
  // Without a time, new Date(date) means UTC midnight, which can show as the day before.
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })
}
