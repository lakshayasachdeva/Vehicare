import { afterEach, expect, test, vi } from 'vitest'
import { formatDate, today } from './dates'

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
