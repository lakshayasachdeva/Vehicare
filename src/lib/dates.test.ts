import { afterEach, expect, test, vi } from 'vitest'
import { addMonths, formatDate, today } from './dates'

afterEach(() => vi.useRealTimers())

test.each([
  ['just after midnight', new Date(2025, 0, 5, 0, 30)],
  ['just before midnight', new Date(2025, 0, 5, 23, 30)],
])('today is the local calendar date %s', (_, now) => {
  vi.useFakeTimers({ now })
  expect(today()).toBe('2025-01-05')
})

test('shows the same day that was stored', () => {
  expect(formatDate('2025-01-05')).toBe(
    new Date(2025, 0, 5).toLocaleDateString(undefined, { dateStyle: 'medium' }),
  )
})

test.each([
  ['2025-01-15', 1, '2025-02-15'],
  ['2025-01-31', 1, '2025-02-28'],
  ['2024-02-29', 12, '2025-02-28'],
  ['2025-11-30', 3, '2026-02-28'],
  ['2025-12-31', 6, '2026-06-30'],
])('%s plus %i months is %s', (date, months, expected) => {
  expect(addMonths(date, months)).toBe(expected)
})
