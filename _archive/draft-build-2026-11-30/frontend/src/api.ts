/** Thin client for the FastAPI calculator backend.
 *
 * Every calculation is performed by the backend — the frontend never computes
 * a result locally. The backend base URL can be overridden with the
 * VITE_API_URL environment variable (defaults to http://localhost:8000).
 */

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export type Operation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'power'
  | 'sqrt'
  | 'percentage'

export async function calculate(
  operation: Operation,
  a: number,
  b?: number,
): Promise<number> {
  const response = await fetch(`${API_BASE}/api/${operation}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(b === undefined ? { a } : { a, b }),
  })
  const data: { result?: number; error?: string } = await response.json()
  if (!response.ok) {
    throw new Error(data.error ?? 'Unexpected error from the server')
  }
  return data.result as number
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/api/health`)
    const data: { status?: string } = await response.json()
    return response.ok && data.status === 'ok'
  } catch {
    return false
  }
}
