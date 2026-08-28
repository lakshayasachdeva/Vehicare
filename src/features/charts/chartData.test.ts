import { expect, test } from 'vitest'
import type { Inspection, Issue } from '../../db/types'
import { axisTicks, countCondition, datePositions, issuesBySystem, recentChecks } from './chartData'

test('shows the latest checks, oldest first, without changing the list', () => {
  const checks = ['c', 'b', 'a'].map((id) => ({ id }) as Inspection)
  expect(recentChecks(checks, 2).map(({ id }) => id)).toEqual(['b', 'c'])
  expect(checks.map(({ id }) => id)).toEqual(['c', 'b', 'a'])
})

test('counts the systems in one condition', () => {
  const good = { condition: 'good', note: '' } as const
  const worn = { condition: 'critical', note: '' } as const
  const check = {
    results: {
      engine: good,
      cooling: good,
      battery: good,
      tyres: worn,
      brakes: worn,
      lights: good,
      fluids: good,
    },
  } as Inspection
  expect(countCondition(check, 'good')).toBe(5)
  expect(countCondition(check, 'critical')).toBe(2)
  expect(countCondition(check, 'not-checked')).toBe(0)
})

test('spaces dates by the time between them', () => {
  expect(datePositions(['2025-01-01', '2025-01-02', '2025-01-05'])).toEqual([0, 25, 100])
  expect(datePositions(['2025-01-01', '2025-01-01'])).toEqual([50, 50])
})

test.each([
  [[42000, 43500, 44000], [42000, 43000, 44000]],
  [[42100, 42190], [42100, 42150, 42200]],
  [[42000, 42000], [42000, 42001]],
  [[0, 0], [0, 1]],
  [[0, 9999999], [0, 5000000, 10000000]],
  [[7, 9], [7, 8, 9]],
])('chooses round axis values for %j', (values, ticks) => {
  expect(axisTicks(values)).toEqual(ticks)
})

test('counts an issue once for every system it affects, most first', () => {
  const issues = [['brakes'], ['brakes', 'tyres'], ['other']].map(
    (systems) => ({ systems }) as Issue,
  )
  expect(issuesBySystem(issues)).toEqual([
    { label: 'Brakes', count: 2 },
    { label: 'Tyres', count: 1 },
    { label: 'Other', count: 1 },
  ])
  expect(issuesBySystem([])).toEqual([])
})
