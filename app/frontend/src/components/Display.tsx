/** Display 1: the working calculator's expression line, big value line. */

import { formatDecimal } from '../utils/format'

interface DisplayProps {
  /** The expression as typed, e.g. `12 + 7` (or the last `12 + 7 = 19`). */
  expression: string
  /** The current value: the entry while typing, the result after `=`. */
  value: string
  /** Backend error message, shown in-line; the entry is preserved. */
  error: string | null
}

export function Display({ expression, value, error }: DisplayProps) {
  return (
    <div className="display" role="status" aria-live="polite">
      <div className="display-expression">{expression || ' '}</div>
      <div className="display-value">{formatDecimal(value)}</div>
      {error !== null && (
        <div className="display-error" role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
