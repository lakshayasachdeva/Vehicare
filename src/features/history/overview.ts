import {
  type Condition,
  type Inspection,
  type Issue,
  type LocalDate,
  VEHICLE_SYSTEMS,
  type VehicleSystem,
} from '../../db/types'
import { unresolvedIssues } from '../issues/issues'

export interface SystemHealth {
  system: VehicleSystem
  /** From the most recent check that looked at this system. */
  condition: Condition
  /** Null when no check has ever looked at it. */
  checkedOn: LocalDate | null
  unresolvedIssues: number
}

/**
 * Where each system stands. Expects checks newest first, as listChecks returns them.
 * A system skipped in the latest check keeps the result from the one before.
 */
export function healthOverview(checks: Inspection[], issues: Issue[]): SystemHealth[] {
  const unresolved = unresolvedIssues(issues)
  return VEHICLE_SYSTEMS.map((system) => {
    const latest = checks.find((check) => check.results[system].condition !== 'not-checked')
    return {
      system,
      condition: latest?.results[system].condition ?? 'not-checked',
      checkedOn: latest?.date ?? null,
      unresolvedIssues: unresolved.filter((issue) => issue.systems.includes(system)).length,
    }
  })
}
