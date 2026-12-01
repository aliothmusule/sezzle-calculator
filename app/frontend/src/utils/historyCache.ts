/**
 * Browser cache for the paper tape (localStorage).
 *
 * The tape is the only state worth keeping across reloads: the backend
 * is the source of truth, but a cached copy lets the UI render the
 * tape immediately on load and keep showing it when the backend is
 * unreachable. Every successful `GET /api/history` overwrites the
 * cache; clearing the tape clears the cache too.
 *
 * The cache is best-effort: corrupt JSON, a wrong shape, or an
 * unavailable `localStorage` all degrade to "no cached tape" instead
 * of throwing. Entries are stored newest first, at most 100 — the
 * same cap as the backend.
 */

import type { HistoryEntry } from '../types'

export const HISTORY_CACHE_KEY = 'sezzle-calculator:history:v1'
export const HISTORY_CACHE_MAX_ENTRIES = 100

/** True when `value` has every field a tape entry needs. */
function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.id === 'string' &&
    typeof entry.timestamp === 'string' &&
    typeof entry.operation === 'string' &&
    typeof entry.a === 'string' &&
    (entry.b === null || typeof entry.b === 'string') &&
    typeof entry.result === 'string' &&
    typeof entry.expression === 'string'
  )
}

/** The cached tape (newest first), or `[]` when there is none. */
export function loadCachedHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_CACHE_KEY)
    if (raw === null) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isHistoryEntry)
      .slice(0, HISTORY_CACHE_MAX_ENTRIES)
  } catch {
    // Corrupt JSON or unavailable storage: start with an empty tape.
    return []
  }
}

/** Overwrite the cached tape (capped at 100 entries, newest first). */
export function saveCachedHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(
      HISTORY_CACHE_KEY,
      JSON.stringify(entries.slice(0, HISTORY_CACHE_MAX_ENTRIES)),
    )
  } catch {
    // Storage full or unavailable: the cache is best-effort.
  }
}

/** Remove the cached tape (used when the tape is cleared). */
export function clearCachedHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_CACHE_KEY)
  } catch {
    // Best-effort, like the rest of this module.
  }
}
