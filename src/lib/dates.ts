import type { LocalDate, Timestamp } from '../db/types'

/** The day on the user's calendar. toISOString would give the UTC date instead. */
export function toLocalDate(moment: Date): LocalDate {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`
}

export function today(): LocalDate {
  return toLocalDate(new Date())
}

/** The same day some months later, or the last day of a month too short to have it. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  const lastDay = new Date(year, month + months, 0).getDate()
  return toLocalDate(new Date(year, month - 1 + months, Math.min(day, lastDay)))
}

export function formatDate(date: LocalDate): string {
  // Without a time, new Date(date) means UTC midnight, which can show as the day before.
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export function formatDateTime(timestamp: Timestamp): string {
  return new Date(timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
