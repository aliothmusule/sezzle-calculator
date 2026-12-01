/**
 * Display 2: the paper tape.
 *
 * Scrollable list, newest at the top, each line `expression = result`
 * plus a timestamp. Clicking a result inserts it as the current entry;
 * clicking an expression recalls it for editing. The footer shows the
 * running total of the tape (click it to copy the exact total) and the
 * Clear tape button (with confirmation).
 *
 * When the backend is unreachable the cached tape keeps showing below
 * the "History unavailable" notice instead of disappearing.
 */

import { useEffect, useRef, useState } from 'react'

import type { HistoryEntry } from '../types'
import { copyText } from '../utils/clipboard'
import { formatDecimal, sumDecimals, sumDecimalsExact } from '../utils/format'

interface TapeProps {
  entries: HistoryEntry[]
  /** True when the history fetch failed (backend unreachable). */
  unavailable: boolean
  onReuse: (value: string) => void
  onRecall: (entry: HistoryEntry) => void
  onClear: () => void
}

function formatTime(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return timestamp
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function Tape({
  entries,
  unavailable,
  onReuse,
  onRecall,
  onClear,
}: TapeProps) {
  const handleClear = () => {
    if (
      window.confirm(
        `Clear the tape? This removes all ${entries.length} ${
          entries.length === 1 ? 'entry' : 'entries'
        }.`,
      )
    ) {
      onClear()
    }
  }

  const runningTotal = sumDecimals(entries.map((entry) => entry.result))
  // The exact total, unformatted — what gets copied to the clipboard.
  const exactTotal = sumDecimalsExact(entries.map((entry) => entry.result))

  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | null>(null)

  // Never leave a pending "Copiado" timer behind on unmount.
  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current)
      }
    }
  }, [])

  const handleCopyTotal = async () => {
    if (!(await copyText(exactTotal))) return
    setCopied(true)
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current)
    }
    copyTimer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section className="tape" aria-label="Paper tape">
      <header className="tape-header">
        <h2>Paper tape</h2>
        <span className="tape-count">{entries.length} entries</span>
      </header>

      {unavailable && (
        <p className="tape-notice">
          History unavailable — is the backend running?
        </p>
      )}

      {entries.length > 0 ? (
        <ol className="tape-list">
          {entries.map((entry) => (
            <li className="tape-entry" key={entry.id}>
              <button
                type="button"
                className="tape-expression"
                title="Recall this calculation"
                onClick={() => onRecall(entry)}
              >
                {entry.expression}
              </button>
              <span aria-hidden="true"> = </span>
              <button
                type="button"
                className="tape-result"
                title="Use this result"
                onClick={() => onReuse(entry.result)}
              >
                {formatDecimal(entry.result)}
              </button>
              <time className="tape-time" title={entry.timestamp}>
                {formatTime(entry.timestamp)}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        !unavailable && (
          <p className="tape-notice">
            No calculations yet — your tape will appear here.
          </p>
        )
      )}

      <footer className="tape-footer">
        <button
          type="button"
          className={`tape-total${copied ? ' copied' : ''}`}
          title="Copiar total exacto"
          aria-label="Copiar total exacto"
          disabled={entries.length === 0}
          onClick={handleCopyTotal}
        >
          Running total:{' '}
          <strong>{copied ? 'Copiado' : formatDecimal(runningTotal)}</strong>
          <svg
            className="tape-copy-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
        <button
          type="button"
          className="tape-clear"
          disabled={entries.length === 0}
          onClick={handleClear}
        >
          Clear tape
        </button>
      </footer>
    </section>
  )
}
