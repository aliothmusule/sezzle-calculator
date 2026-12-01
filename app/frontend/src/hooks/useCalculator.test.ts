/** Tests for the calculator state machine. The API is mocked; the real
 * backend is exercised only by the integration smoke test. */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

import {
  calculate,
  checkHealth,
  clearHistory as apiClearHistory,
  getHistory,
} from '../api'
import { ApiError } from '../types'
import type { HistoryEntry, Operation } from '../types'
import { loadCachedHistory, saveCachedHistory } from '../utils/historyCache'
import { useCalculator } from './useCalculator'

vi.mock('../api', () => ({
  calculate: vi.fn(),
  getHistory: vi.fn(),
  clearHistory: vi.fn(),
  checkHealth: vi.fn(),
}))

const mockCalculate = vi.mocked(calculate)
const mockGetHistory = vi.mocked(getHistory)
const mockClearHistory = vi.mocked(apiClearHistory)
const mockCheckHealth = vi.mocked(checkHealth)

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
  vi.resetAllMocks()
  window.localStorage.clear()
  mockCheckHealth.mockResolvedValue(true)
  mockGetHistory.mockResolvedValue([])
  mockClearHistory.mockResolvedValue(2)
  // Integer-exact stand-in for the backend (tests use integers only),
  // with the same expression strings the real backend builds.
  const SYMBOLS: Record<Operation, string> = {
    add: '+',
    subtract: '−',
    multiply: '×',
    divide: '÷',
    power: '^',
    sqrt: '√',
    percentage: '%',
  }
  mockCalculate.mockImplementation(
    async (op: Operation, a: string, b?: string) => {
      const x = Number(a)
      const y = b === undefined ? undefined : Number(b)
      let result = '0'
      switch (op) {
        case 'add':
          result = String(x + (y ?? 0))
          break
        case 'subtract':
          result = String(x - (y ?? 0))
          break
        case 'multiply':
          result = String(x * (y ?? 0))
          break
        case 'divide':
          result = String(x / (y ?? 1))
          break
        case 'power':
          result = String(x ** (y ?? 0))
          break
        case 'sqrt':
          result = String(Math.sqrt(x))
          break
        case 'percentage':
          result = String((x / 100) * (y ?? 0))
          break
      }
      const expression =
        op === 'sqrt'
          ? `√${a}`
          : op === 'percentage'
            ? `${a}% of ${b ?? ''}`
            : `${a} ${SYMBOLS[op]} ${b ?? ''}`
      return { id: 'id-1', result, expression }
    },
  )
})

async function renderCalculator() {
  const hook = renderHook(() => useCalculator())
  await waitFor(() => expect(hook.result.current.online).toBe(true))
  return hook
}

describe('digit entry', () => {
  it('builds the expression as digits are typed', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    expect(result.current.expression).toBe('12 + 7')
    expect(result.current.displayValue).toBe('7')
  })

  it('starts a decimal with 0. and allows only one decimal point', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('.')
      result.current.inputDigit('5')
      result.current.inputDigit('.')
    })
    expect(result.current.displayValue).toBe('0.5')
  })

  it('replaces a leading zero', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('0')
      result.current.inputDigit('5')
    })
    expect(result.current.displayValue).toBe('5')
  })
})

describe('equals', () => {
  it('calls the API and stores the result', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(mockCalculate).toHaveBeenCalledWith('add', '12', '7')
    expect(result.current.result).toBe('19')
    expect(result.current.displayValue).toBe('19')
    expect(result.current.expression).toBe('12 + 7 = 19')
    expect(result.current.error).toBeNull()
  })

  it('chains the result as the next `a` (running total)', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    await act(async () => {
      await result.current.equals()
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('3')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(mockCalculate).toHaveBeenLastCalledWith('add', '19', '3')
    expect(result.current.result).toBe('22')
  })

  it('keeps the entry and shows the backend message on error', async () => {
    const { result } = await renderCalculator()
    mockCalculate.mockRejectedValueOnce(
      new ApiError('Division by zero is not allowed', 400),
    )
    act(() => {
      result.current.inputDigit('1')
    })
    await act(async () => {
      await result.current.inputOperator('divide')
    })
    act(() => {
      result.current.inputDigit('0')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(result.current.error).toBe('Division by zero is not allowed')
    expect(result.current.displayValue).toBe('0')
    expect(result.current.result).toBeNull()
  })

  it('a digit after = starts a fresh entry', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(result.current.result).toBe('19')
    act(() => {
      result.current.inputDigit('5')
    })
    expect(result.current.displayValue).toBe('5')
    expect(result.current.expression).toBe('5')
    expect(result.current.result).toBeNull()
  })

  it('does nothing without a pending operation', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('5')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(mockCalculate).not.toHaveBeenCalled()
    expect(result.current.result).toBeNull()
  })
})

describe('operator chaining', () => {
  it('finishes the pending calculation when a new operator is pressed', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    await act(async () => {
      await result.current.inputOperator('multiply')
    })
    expect(mockCalculate).toHaveBeenCalledWith('add', '12', '7')
    expect(result.current.expression).toBe('19 ×')
    act(() => {
      result.current.inputDigit('3')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(mockCalculate).toHaveBeenLastCalledWith('multiply', '19', '3')
    expect(result.current.result).toBe('57')
  })
})

describe('sqrt', () => {
  it('computes immediately on the current value', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('9')
    })
    await act(async () => {
      await result.current.inputOperator('sqrt')
    })
    expect(mockCalculate).toHaveBeenCalledWith('sqrt', '9', undefined)
    expect(result.current.result).toBe('3')
  })
})

describe('clear and backspace', () => {
  it('C resets the entry, operation and result', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.inputOperator('add')
    })
    act(() => {
      result.current.inputDigit('7')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(result.current.result).toBe('19')
    act(() => {
      result.current.clear()
    })
    expect(result.current.displayValue).toBe('0')
    expect(result.current.expression).toBe('')
    expect(result.current.result).toBeNull()
  })

  it('backspace deletes the last digit', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputDigit('2')
      result.current.inputDigit('3')
      result.current.backspace()
    })
    expect(result.current.displayValue).toBe('12')
  })
})

describe('tape reuse', () => {
  it('reuseResult sets the entry', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.reuseResult('42')
    })
    expect(result.current.displayValue).toBe('42')
    expect(result.current.entry).toBe('42')
  })

  it('recallEntry restores the operands of a binary entry', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.recallEntry(entry())
    })
    expect(result.current.expression).toBe('12 + 7')
    expect(result.current.displayValue).toBe('7')
    await act(async () => {
      await result.current.equals()
    })
    expect(mockCalculate).toHaveBeenCalledWith('add', '12', '7')
  })

  it('recallEntry of a sqrt entry sets the entry to its operand', async () => {
    const { result } = await renderCalculator()
    act(() => {
      result.current.recallEntry(
        entry({
          operation: 'sqrt',
          a: '9',
          b: null,
          result: '3',
          expression: '√9',
        }),
      )
    })
    expect(result.current.displayValue).toBe('9')
  })
})

describe('history', () => {
  it('loads the tape on mount', async () => {
    mockGetHistory.mockResolvedValue([entry(), entry({ id: 'id-2' })])
    const { result } = renderHook(() => useCalculator())
    await waitFor(() =>
      expect(result.current.history).toHaveLength(2),
    )
    expect(result.current.historyError).toBe(false)
  })

  it('refreshes the tape after a calculation', async () => {
    mockGetHistory.mockResolvedValue([entry()])
    const { result } = await renderCalculator()
    act(() => {
      result.current.inputDigit('1')
      result.current.inputOperator('add')
      result.current.inputDigit('2')
    })
    await act(async () => {
      await result.current.equals()
    })
    expect(result.current.history).toHaveLength(1)
  })

  it('clearHistory empties the tape', async () => {
    mockGetHistory.mockResolvedValue([entry()])
    const { result } = await renderCalculator()
    expect(result.current.history).toHaveLength(1)
    await act(async () => {
      await result.current.clearHistory()
    })
    expect(mockClearHistory).toHaveBeenCalled()
    expect(result.current.history).toHaveLength(0)
  })

  it('a failed history fetch sets historyError', async () => {
    mockGetHistory.mockRejectedValueOnce(new Error('backend down'))
    const { result } = renderHook(() => useCalculator())
    await waitFor(() => expect(result.current.historyError).toBe(true))
  })

  it('a failed clear sets historyError', async () => {
    mockClearHistory.mockRejectedValueOnce(new Error('backend down'))
    const { result } = await renderCalculator()
    await act(async () => {
      await result.current.clearHistory()
    })
    expect(result.current.historyError).toBe(true)
  })
})

describe('history cache', () => {
  it('shows the cached tape immediately, then replaces it with fresh entries', async () => {
    saveCachedHistory([entry(), entry({ id: 'id-2' })])
    mockGetHistory.mockResolvedValue([entry({ id: 'id-3' })])
    const { result } = renderHook(() => useCalculator())
    // Cached tape renders before the API answers.
    expect(result.current.history).toHaveLength(2)
    await waitFor(() => expect(result.current.history).toHaveLength(1))
    expect(result.current.history[0].id).toBe('id-3')
    // And the fresh tape was written back to the cache.
    expect(loadCachedHistory()).toEqual([entry({ id: 'id-3' })])
  })

  it('keeps the cached tape when the history fetch fails', async () => {
    saveCachedHistory([entry()])
    mockGetHistory.mockRejectedValueOnce(new Error('backend down'))
    const { result } = renderHook(() => useCalculator())
    expect(result.current.history).toHaveLength(1)
    await waitFor(() => expect(result.current.historyError).toBe(true))
    expect(result.current.history).toHaveLength(1)
    expect(loadCachedHistory()).toEqual([entry()])
  })

  it('clearHistory also clears the browser cache', async () => {
    mockGetHistory.mockResolvedValue([entry()])
    const { result } = await renderCalculator()
    expect(result.current.history).toHaveLength(1)
    expect(loadCachedHistory()).toEqual([entry()])
    await act(async () => {
      await result.current.clearHistory()
    })
    expect(result.current.history).toHaveLength(0)
    expect(loadCachedHistory()).toEqual([])
  })
})
