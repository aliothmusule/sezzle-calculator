/**
 * The ONLY file that calls `fetch`. Every other module talks to the
 * backend through these four functions.
 *
 * Operands are sent as strings so exactness survives serialization
 * (`"0.1"`, never the JSON number `0.1`). A 400 response throws an
 * `ApiError` carrying the backend's `error` message verbatim, so the UI
 * has exactly one error case to handle.
 */

import type { CalculationResult, HistoryEntry, Operation } from './types'
import { ApiError } from './types'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, init)
  } catch {
    throw new ApiError('Could not reach the backend — is it running?', 0)
  }
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    try {
      const body = (await response.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // Keep the fallback message when the body is not JSON.
    }
    throw new ApiError(message, response.status)
  }
  return (await response.json()) as T
}

/**
 * Run one operation on the backend. Returns the result as a Decimal
 * string. Throws `ApiError` with the backend's message on a 400.
 */
export async function calculate(
  op: Operation,
  a: string,
  b?: string,
): Promise<CalculationResult> {
  const body = b === undefined ? { a } : { a, b }
  return request<CalculationResult>(`/api/${op}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** The paper tape: entries newest first, at most 100. */
export async function getHistory(): Promise<HistoryEntry[]> {
  const data = await request<{ entries: HistoryEntry[]; count: number }>(
    '/api/history',
  )
  return data.entries
}

/** Clear the tape. Returns how many entries were removed. */
export async function clearHistory(): Promise<number> {
  const data = await request<{ cleared: number }>('/api/history', {
    method: 'DELETE',
  })
  return data.cleared
}

/** `true` when the backend answers `/api/health` with `{"status": "ok"}`. */
export async function checkHealth(): Promise<boolean> {
  try {
    const data = await request<{ status: string }>('/api/health')
    return data.status === 'ok'
  } catch {
    return false
  }
}
