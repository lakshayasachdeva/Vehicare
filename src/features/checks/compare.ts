import {
  type Condition,
  type Inspection,
  type LocalDate,
  VEHICLE_SYSTEMS,
  type VehicleSystem,
} from '../../db/types'

export type Change = 'improved' | 'worse' | 'same' | 'unknown'

export const CHANGE_LABELS: Record<Change, string> = {
  improved: 'Improved',
  worse: 'Worse',
  same: 'No change',
  unknown: 'Not comparable',
}

type Result = Inspection['results'][VehicleSystem]

export interface SystemChange {
  system: VehicleSystem
  before: Result
  after: Result
  change: Change
}

const rank: Record<Exclude<Condition, 'not-checked'>, number> = {
  good: 0,
  'needs-attention': 1,
  critical: 2,
}

/** Unknown when either check skipped the system, since there is nothing to compare. */
function compareConditions(before: Condition, after: Condition): Change {
  if (before === 'not-checked' || after === 'not-checked') return 'unknown'
  const difference = rank[after] - rank[before]
  if (difference === 0) return 'same'
  return difference < 0 ? 'improved' : 'worse'
}

export function compareSystems(before: Inspection, after: Inspection): SystemChange[] {
  return VEHICLE_SYSTEMS.map((system) => ({
    system,
    before: before.results[system],
    after: after.results[system],
    change: compareConditions(before.results[system].condition, after.results[system].condition),
  }))
}

export interface RecurringProblem {
  system: VehicleSystem
  /** Checks that found the system needing attention or critical. */
  found: number
  /** Checks that looked at the system at all. */
  checked: number
}

/** Systems with a problem in two or more checks, most frequent first. */
export function recurringProblems(checks: Inspection[]): RecurringProblem[] {
  return VEHICLE_SYSTEMS.map((system) => {
    const conditions = checks
      .map((check) => check.results[system].condition)
      .filter((condition) => condition !== 'not-checked')
    return {
      system,
      found: conditions.filter((condition) => condition !== 'good').length,
      checked: conditions.length,
    }
  })
    .filter(({ found }) => found >= 2)
    .sort((a, b) => b.found - a.found)
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  // Both are read as UTC, so a clock change in between cannot shift the result.
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}
