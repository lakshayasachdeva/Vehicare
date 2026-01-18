import { expect, test } from 'vitest'
import {
  type Condition,
  type Inspection,
  type Issue,
  VEHICLE_SYSTEMS,
  type VehicleSystem,
} from '../../db/types'
import { unresolvedIssues } from '../issues/issues'
import { healthOverview } from './overview'

const at = '2025-01-01T00:00:00.000Z'

const check = (date: string, found: Partial<Record<VehicleSystem, Condition>>): Inspection => ({
  id: date,
  vehicleId: 'v1',
  date,
  odometer: 1,
  notes: '',
  results: Object.fromEntries(
    VEHICLE_SYSTEMS.map((system) => [
      system,
      { condition: found[system] ?? 'not-checked', note: '' },
    ]),
  ) as Inspection['results'],
  createdAt: at,
  updatedAt: at,
})

const issue = (id: string, fields: Partial<Issue>): Issue => ({
  id,
  vehicleId: 'v1',
  title: id,
  description: '',
  systems: ['brakes'],
  severity: 'low',
  status: 'open',
  reportedOn: '2025-01-01',
  resolvedOn: null,
  createdAt: at,
  updatedAt: at,
  ...fields,
})

test('uses the latest result for each system and ignores "not checked"', () => {
  const overview = healthOverview(
    [
      check('2025-03-01', { engine: 'good' }),
      check('2025-02-01', { engine: 'critical', brakes: 'needs-attention' }),
    ],
    [],
  )
  expect(overview.map((entry) => entry.system)).toEqual([...VEHICLE_SYSTEMS])
  const find = (system: VehicleSystem) => overview.find((entry) => entry.system === system)
  expect(find('engine')).toMatchObject({ condition: 'good', checkedOn: '2025-03-01' })
  expect(find('brakes')).toMatchObject({ condition: 'needs-attention', checkedOn: '2025-02-01' })
  expect(find('tyres')).toMatchObject({ condition: 'not-checked', checkedOn: null })
})

test('counts unresolved issues for every system they affect', () => {
  const overview = healthOverview(
    [],
    [
      issue('a', { systems: ['brakes', 'tyres'] }),
      issue('b', { status: 'investigating' }),
      issue('c', { status: 'resolved' }),
      issue('d', { systems: ['other'] }),
    ],
  )
  const counts = Object.fromEntries(overview.map((e) => [e.system, e.unresolvedIssues]))
  expect(counts).toMatchObject({ brakes: 2, tyres: 1, engine: 0 })
})

test('puts the most severe unresolved issues first and otherwise keeps the order', () => {
  const sorted = unresolvedIssues([
    issue('low', {}),
    issue('fixed', { severity: 'critical', status: 'resolved' }),
    issue('moderate-1', { severity: 'moderate' }),
    issue('critical', { severity: 'critical' }),
    issue('moderate-2', { severity: 'moderate', status: 'investigating' }),
  ])
  expect(sorted.map((entry) => entry.id)).toEqual(['critical', 'moderate-1', 'moderate-2', 'low'])
})
