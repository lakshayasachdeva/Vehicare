import type { Condition } from '../../db/types'
import type { Change } from './compare'

export const conditionText: Record<Condition, string> = {
  good: 'font-medium text-good',
  'needs-attention': 'font-medium text-warning',
  critical: 'font-medium text-danger',
  'not-checked': 'text-muted',
}

export const changeText: Record<Change, string> = {
  improved: 'font-medium text-good',
  worse: 'font-medium text-danger',
  same: 'text-muted',
  unknown: 'text-muted',
}

/** A tint behind the systems that changed, so they stand out in the list. */
export const changeBackground: Record<Change, string> = {
  improved: 'bg-good/10',
  worse: 'bg-danger/10',
  same: '',
  unknown: '',
}
