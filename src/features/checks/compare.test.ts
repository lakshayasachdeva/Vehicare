import { expect, test } from 'vitest'
import {
  type Condition,
  type Inspection,
  VEHICLE_SYSTEMS,
  type VehicleSystem,
} from '../../db/types'
import { compareSystems, daysBetween, recurringProblems } from './compare'

const check = (found: Partial<Record<VehicleSystem, Condition>>): Inspection => ({
  id: 'c1',
  vehicleId: 'v1',
  date: '2025-01-01',
  odometer: 1,
  notes: '',
  results: Object.fromEntries(
    VEHICLE_SYSTEMS.map((system) => [
      system,
      { condition: found[system] ?? 'not-checked', note: '' },
    ]),
  ) as Inspection['results'],
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
})

test.each<[Condition, Condition, string]>([
  ['critical', 'good', 'improved'],
  ['critical', 'needs-attention', 'improved'],
  ['good', 'needs-attention', 'worse'],
  ['needs-attention', 'critical', 'worse'],
  ['good', 'good', 'same'],
  ['not-checked', 'good', 'unknown'],
  ['critical', 'not-checked', 'unknown'],
])('%s then %s is %s', (before, after, expected) => {
  const changes = compareSystems(check({ brakes: before }), check({ brakes: after }))
  expect(changes.find(({ system }) => system === 'brakes')?.change).toBe(expected)
  expect(changes).toHaveLength(VEHICLE_SYSTEMS.length)
})

test('finds systems with a problem in two or more checks', () => {
  const checks = [
    check({ brakes: 'critical', tyres: 'needs-attention', engine: 'good' }),
    check({ brakes: 'needs-attention', tyres: 'good', engine: 'critical' }),
    check({ brakes: 'critical', tyres: 'needs-attention' }),
  ]
  expect(recurringProblems(checks)).toEqual([
    { system: 'brakes', found: 3, checked: 3 },
    { system: 'tyres', found: 2, checked: 3 },
  ])
})

test('counts whole days between two dates', () => {
  expect(daysBetween('2025-01-01', '2025-01-01')).toBe(0)
  expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2)
  expect(daysBetween('2025-03-01', '2025-04-01')).toBe(31)
})
