import {
  type Condition,
  type Inspection,
  type Issue,
  type LocalDate,
  VEHICLE_SYSTEMS,
} from '../../db/types'
import { ISSUE_SYSTEM_LABELS } from '../issues/issues'

/** The most recent checks, oldest first. Expects them newest first, as listChecks returns them. */
export function recentChecks(checks: Inspection[], limit: number): Inspection[] {
  return checks.slice(0, limit).reverse()
}

export function countCondition(check: Inspection, condition: Condition): number {
  return VEHICLE_SYSTEMS.filter((system) => check.results[system].condition === condition).length
}

/** Where each date falls between the first and the last, from 0 to 100. */
export function datePositions(dates: LocalDate[]): number[] {
  const times = dates.map((date) => Date.parse(date))
  const first = Math.min(...times)
  const span = Math.max(...times) - first
  return times.map((time) => (span === 0 ? 50 : ((time - first) / span) * 100))
}

/** Round axis values, about three steps apart, that cover every reading. */
export function axisTicks(values: number[]): number[] {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const rough = Math.max((high - low) / 3, 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((size) => size * power).find((size) => size >= rough)!
  const start = Math.floor(low / step)
  // At least one step, so readings that are all the same still get a scale.
  const end = Math.max(Math.ceil(high / step), start + 1)
  return Array.from({ length: end - start + 1 }, (_, index) => (start + index) * step)
}

/** How many issues have affected each system, most first, leaving out systems with none. */
export function issuesBySystem(issues: Issue[]): { label: string; count: number }[] {
  return Object.entries(ISSUE_SYSTEM_LABELS)
    .map(([system, label]) => ({
      label,
      count: issues.filter((issue) => (issue.systems as string[]).includes(system)).length,
    }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
}
