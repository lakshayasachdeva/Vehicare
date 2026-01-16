import type { LocalDate, Timestamp } from '../db/types'

/** The day on the user's calendar. toISOString would give the UTC date instead. */
export function toLocalDate(moment: Date): LocalDate {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`
}

export function today(): LocalDate {
  return toLocalDate(new Date())
}

export function formatDate(date: LocalDate): string {
  // Without a time, new Date(date) means UTC midnight, which can show as the day before.
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })
}

export function formatDateTime(timestamp: Timestamp): string {
  return new Date(timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
