/** Operation names — the same strings the backend API uses. */
export type Operation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'power'
  | 'sqrt'
  | 'percentage'

/** One entry of the paper tape, as returned by `GET /api/history`. */
export interface HistoryEntry {
  id: string
  timestamp: string
  operation: Operation
  a: string
  b: string | null
  result: string
  expression: string
}

/** The response of a calculation: the result as a Decimal string. */
export interface CalculationResult {
  id: string
  result: string
  expression: string
}

/** An error from the backend API (or from not reaching it at all). */
export class ApiError extends Error {
  /** HTTP status, or `0` when the backend could not be reached. */
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}
