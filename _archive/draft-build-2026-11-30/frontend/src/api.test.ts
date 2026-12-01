import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calculate, checkHealth } from './api'

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function jsonResponse(ok: boolean, body: unknown) {
  return { ok, json: async () => body }
}

describe('calculate', () => {
  it('posts a and b to the operation endpoint and returns the result', async () => {
    fetchMock.mockResolvedValue(jsonResponse(true, { result: 5 }))
    const result = await calculate('add', 2, 3)
    expect(result).toBe(5)
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/add',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: 2, b: 3 }),
      },
    )
  })

  it('sends only "a" for sqrt', async () => {
    fetchMock.mockResolvedValue(jsonResponse(true, { result: 4 }))
    const result = await calculate('sqrt', 16)
    expect(result).toBe(4)
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/sqrt',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: 16 }),
      },
    )
  })

  it('throws the backend error message on a 400 response', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(false, { error: 'Division by zero is not allowed' }),
    )
    await expect(calculate('divide', 1, 0)).rejects.toThrow(
      'Division by zero is not allowed',
    )
  })

  it('throws a generic message when the error body has no error key', async () => {
    fetchMock.mockResolvedValue(jsonResponse(false, {}))
    await expect(calculate('add', 1, 2)).rejects.toThrow(
      'Unexpected error from the server',
    )
  })
})

describe('checkHealth', () => {
  it('returns true when the backend reports status ok', async () => {
    fetchMock.mockResolvedValue(jsonResponse(true, { status: 'ok' }))
    await expect(checkHealth()).resolves.toBe(true)
  })

  it('returns false when the backend reports another status', async () => {
    fetchMock.mockResolvedValue(jsonResponse(true, { status: 'down' }))
    await expect(checkHealth()).resolves.toBe(false)
  })

  it('returns false when the request fails', async () => {
    fetchMock.mockRejectedValue(new Error('network down'))
    await expect(checkHealth()).resolves.toBe(false)
  })
})
