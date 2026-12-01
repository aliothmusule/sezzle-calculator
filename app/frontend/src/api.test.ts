/** Tests for the API client — the only module that calls `fetch`. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import {
  calculate,
  checkHealth,
  clearHistory,
  getHistory,
} from './api'
import { ApiError } from './types'
import type { HistoryEntry } from './types'

const fetchMock = vi.fn()

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as unknown as Response
}

const entry: HistoryEntry = {
  id: 'abc123',
  timestamp: '2026-12-04T10:15:00Z',
  operation: 'add',
  a: '0.1',
  b: '0.2',
  result: '0.3',
  expression: '0.1 + 0.2',
}

describe('calculate', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts operands as strings (not numbers) to the right URL', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'abc123', result: '0.3', expression: '0.1 + 0.2' }),
    )
    const result = await calculate('add', '0.1', '0.2')
    expect(result.result).toBe('0.3')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/add',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: '0.1', b: '0.2' }),
      },
    )
  })

  it('sends only `a` for unary operations', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ id: 'abc123', result: '3', expression: '√9' }),
    )
    await calculate('sqrt', '9')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/sqrt',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: '9' }),
      },
    )
  })

  it('throws the backend message on a 400', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'Division by zero is not allowed' }, false, 400),
    )
    await expect(calculate('divide', '1', '0')).rejects.toThrow(ApiError)
    await expect(calculate('divide', '1', '0')).rejects.toThrow(
      'Division by zero is not allowed',
    )
  })

  it('throws a friendly message when the backend is unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(calculate('add', '1', '2')).rejects.toThrow(
      'Could not reach the backend — is it running?',
    )
  })
})

describe('getHistory', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('parses the entries from the response', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ entries: [entry], count: 1 }),
    )
    const entries = await getHistory()
    expect(entries).toEqual([entry])
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/history',
      undefined,
    )
  })
})

describe('clearHistory', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns the number of entries cleared', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ cleared: 2 }))
    const cleared = await clearHistory()
    expect(cleared).toBe(2)
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/history',
      { method: 'DELETE' },
    )
  })
})

describe('checkHealth', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns true when the backend answers ok', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }))
    await expect(checkHealth()).resolves.toBe(true)
  })

  it('returns false on a non-ok status', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: 'error' }))
    await expect(checkHealth()).resolves.toBe(false)
  })

  it('returns false on an HTTP error', async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, false, 500))
    await expect(checkHealth()).resolves.toBe(false)
  })

  it('returns false when the backend is unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(checkHealth()).resolves.toBe(false)
  })
})
