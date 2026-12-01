/**
 * The calculator state machine.
 *
 * Owns the entry, the pending operation, the result, the error, the
 * loading state and the history. All arithmetic goes through the backend
 * (`api.calculate`) — the frontend never computes with floats — and the
 * history is refreshed after every successful calculation.
 *
 * The tape is also cached in the browser (`utils/historyCache`): the
 * cached entries render immediately on load, a successful fetch from
 * the backend overwrites the cache, and when the backend is
 * unreachable the cached tape keeps showing.
 *
 * Accountant behaviour: after `=`, the result becomes the running total,
 * so `12 + 7 = 19` followed by `+ 3 =` shows `19 + 3 = 22`.
 */

import { useCallback, useEffect, useState } from 'react'

import {
  calculate,
  checkHealth,
  clearHistory as apiClearHistory,
  getHistory,
} from '../api'
import type { HistoryEntry, Operation } from '../types'
import { ApiError } from '../types'
import {
  clearCachedHistory,
  loadCachedHistory,
  saveCachedHistory,
} from '../utils/historyCache'

/** Entry length cap — matches the backend's 28-digit Decimal context. */
const MAX_ENTRY_LENGTH = 28

export const OPERATOR_SYMBOLS: Record<Operation, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
  sqrt: '√',
  percentage: '%',
}

function isBinary(op: Operation): boolean {
  return op !== 'sqrt'
}

/** Render a pending expression, e.g. `12 + 7`, `15% of 200`, `√9`. */
function buildExpression(op: Operation, a: string, b: string): string {
  if (op === 'sqrt') return `√${a}`
  if (op === 'percentage') return b === '' ? `${a}% of` : `${a}% of ${b}`
  return b === '' ? `${a} ${OPERATOR_SYMBOLS[op]}` : `${a} ${OPERATOR_SYMBOLS[op]} ${b}`
}

export function useCalculator() {
  const [entry, setEntry] = useState('')
  const [storedValue, setStoredValue] = useState<string | null>(null)
  const [operation, setOperation] = useState<Operation | null>(null)
  const [lastExpression, setLastExpression] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadCachedHistory(),
  )
  const [historyError, setHistoryError] = useState(false)
  const [online, setOnline] = useState<boolean | null>(null)

  const refreshHistory = useCallback(async () => {
    try {
      const entries = await getHistory()
      setHistory(entries)
      saveCachedHistory(entries)
      setHistoryError(false)
    } catch {
      // Keep the cached tape on screen; the Tape shows the notice.
      setHistoryError(true)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    checkHealth().then((ok) => {
      if (!cancelled) setOnline(ok)
    })
    refreshHistory()
    return () => {
      cancelled = true
    }
  }, [refreshHistory])

  /** Run one calculation on the backend and record it on the tape. */
  const compute = useCallback(
    async (op: Operation, a: string, b?: string): Promise<string | null> => {
      setLoading(true)
      setError(null)
      try {
        const response = await calculate(op, a, b)
        setResult(response.result)
        setStoredValue(response.result)
        setEntry('')
        setOperation(null)
        setLastExpression(`${response.expression} = ${response.result}`)
        await refreshHistory()
        return response.result
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Something went wrong',
        )
        return null
      } finally {
        setLoading(false)
      }
    },
    [refreshHistory],
  )

  const inputDigit = useCallback(
    (digit: string) => {
      if (loading) return
      setError(null)
      if (result !== null) {
        // A calculation just finished: a digit starts a fresh entry.
        setResult(null)
        setStoredValue(null)
        setLastExpression(null)
        setEntry(digit === '.' ? '0.' : digit)
        return
      }
      setLastExpression(null)
      setEntry((prev) => {
        if (digit === '.') {
          if (prev.includes('.')) return prev
          return prev === '' ? '0.' : prev + '.'
        }
        if (prev === '0') return digit
        if (prev.length >= MAX_ENTRY_LENGTH) return prev
        return prev + digit
      })
    },
    [loading, result],
  )

  const inputOperator = useCallback(
    async (op: Operation) => {
      if (loading) return
      if (op === 'sqrt') {
        // Unary: compute immediately on the current value.
        const target = entry !== '' ? entry : result
        if (target === null || target === '') return
        await compute('sqrt', target)
        return
      }
      if (entry !== '' && storedValue !== null && operation !== null) {
        // Chain: finish the pending calculation, then start the new one.
        const chained = await compute(operation, storedValue, entry)
        if (chained === null) return // error: keep the state to fix it
        setStoredValue(chained)
        setResult(null)
        setLastExpression(null)
        setOperation(op)
        return
      }
      if (entry !== '') {
        setStoredValue(entry)
        setEntry('')
        setOperation(op)
        setResult(null)
        setLastExpression(null)
        setError(null)
        return
      }
      if (storedValue !== null) {
        // Change the pending operator (e.g. pressed + then −), or chain
        // the just-computed result into the next operation. Clearing the
        // result matters: otherwise the next digit would reset the
        // stored value (inputDigit treats a set result as "start fresh").
        setOperation(op)
        setResult(null)
        setLastExpression(null)
        setError(null)
      }
    },
    [loading, entry, storedValue, operation, result, compute],
  )

  const equals = useCallback(async () => {
    if (
      loading ||
      operation === null ||
      !isBinary(operation) ||
      storedValue === null ||
      entry === ''
    ) {
      return
    }
    await compute(operation, storedValue, entry)
  }, [loading, operation, storedValue, entry, compute])

  const clear = useCallback(() => {
    setEntry('')
    setStoredValue(null)
    setOperation(null)
    setResult(null)
    setLastExpression(null)
    setError(null)
  }, [])

  const backspace = useCallback(() => {
    if (loading) return
    setEntry((prev) => prev.slice(0, -1))
    setError(null)
  }, [loading])

  /** Insert a tape result as the current entry (fresh calculation). */
  const reuseResult = useCallback((value: string) => {
    setEntry(value)
    setStoredValue(null)
    setOperation(null)
    setResult(null)
    setLastExpression(null)
    setError(null)
  }, [])

  /** Recall a tape entry for editing: restores its operands. */
  const recallEntry = useCallback((item: HistoryEntry) => {
    setError(null)
    setResult(null)
    setLastExpression(null)
    if (item.operation === 'sqrt') {
      setEntry(item.a)
      setStoredValue(null)
      setOperation(null)
    } else {
      setStoredValue(item.a)
      setOperation(item.operation)
      setEntry(item.b ?? '')
    }
  }, [])

  const clearHistory = useCallback(async () => {
    try {
      await apiClearHistory()
      setHistory([])
      clearCachedHistory()
    } catch {
      setHistoryError(true)
    }
  }, [])

  const expression =
    operation !== null && storedValue !== null
      ? buildExpression(operation, storedValue, entry)
      : (lastExpression ?? entry)

  const displayValue = entry !== '' ? entry : (result ?? storedValue ?? '0')

  return {
    entry,
    storedValue,
    operation,
    expression,
    displayValue,
    result,
    error,
    loading,
    history,
    historyError,
    online,
    inputDigit,
    inputOperator,
    equals,
    clear,
    backspace,
    reuseResult,
    recallEntry,
    clearHistory,
    refreshHistory,
  }
}
