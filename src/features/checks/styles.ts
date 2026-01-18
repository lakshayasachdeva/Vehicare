import type { Condition } from '../../db/types'

export const conditionText: Record<Condition, string> = {
  good: 'font-medium text-good',
  'needs-attention': 'font-medium text-warning',
  critical: 'font-medium text-danger',
  'not-checked': 'text-muted',
}
