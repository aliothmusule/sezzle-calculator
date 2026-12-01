/** Tests for the localStorage history cache. */

import { describe, it, expect, vi, beforeEach } from 'vitest'

import type { HistoryEntry } from '../types'
import {
  HISTORY_CACHE_KEY,
  HISTORY_CACHE_MAX_ENTRIES,
  clearCachedHistory,
  loadCachedHistory,
  saveCachedHistory,
} from './historyCache'

function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: 'id-1',
    timestamp: '2026-12-04T10:15:00Z',
    operation: 'add',
    a: '12',
    b: '7',
    result: '19',
    expression: '12 + 7',
    ...overrides,
  }
}

beforeEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('save/load round-trip', () => {
  it('saves and loads the same entries, newest first', () => {
    const entries = [entry({ id: 'id-2' }), entry()]
    saveCachedHistory(entries)
    expect(loadCachedHistory()).toEqual(entries)
  })

  it('returns [] when nothing was cached', () => {
    expect(loadCachedHistory()).toEqual([])
  })

  it('clear removes the cached tape', () => {
    saveCachedHistory([entry()])
    clearCachedHistory()
    expect(loadCachedHistory()).toEqual([])
    expect(window.localStorage.getItem(HISTORY_CACHE_KEY)).toBeNull()
  })
})

describe('corrupt or wrong-shaped cache', () => {
  it('ignores corrupt JSON', () => {
    window.localStorage.setItem(HISTORY_CACHE_KEY, '{not json')
    expect(loadCachedHistory()).toEqual([])
  })

  it('ignores a cached value that is not an array', () => {
    window.localStorage.setItem(HISTORY_CACHE_KEY, '"hello"')
    expect(loadCachedHistory()).toEqual([])
  })

  it('drops entries missing required fields and keeps the valid ones', () => {
    window.localStorage.setItem(
      HISTORY_CACHE_KEY,
      JSON.stringify([
        entry(),
        { id: 'bad', result: '19' },
        'not-an-entry',
        entry({ id: 'id-3' }),
      ]),
    )
    expect(loadCachedHistory()).toEqual([entry(), entry({ id: 'id-3' })])
  })
})

describe('100-entry cap', () => {
  it('keeps only the first 100 entries on save and on load', () => {
    const many = Array.from({ length: 101 }, (_, i) =>
      entry({ id: `id-${i}` }),
    )
    saveCachedHistory(many)
    const loaded = loadCachedHistory()
    expect(loaded).toHaveLength(HISTORY_CACHE_MAX_ENTRIES)
    expect(loaded[0].id).toBe('id-0')
    expect(loaded[99].id).toBe('id-99')

    // A pre-existing oversized cache is capped on load too.
    window.localStorage.setItem(HISTORY_CACHE_KEY, JSON.stringify(many))
    expect(loadCachedHistory()).toHaveLength(HISTORY_CACHE_MAX_ENTRIES)
  })
})

describe('unavailable storage', () => {
  it('save does not throw when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(() => saveCachedHistory([entry()])).not.toThrow()
  })

  it('load returns [] when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(loadCachedHistory()).toEqual([])
  })

  it('clear does not throw when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => clearCachedHistory()).not.toThrow()
  })
})
