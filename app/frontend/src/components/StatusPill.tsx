/** Backend status pill: online, offline, or still checking. */

interface StatusPillProps {
  /** `true` online, `false` offline, `null` while checking. */
  online: boolean | null
}

export function StatusPill({ online }: StatusPillProps) {
  if (online === null) {
    return <span className="status-pill status-checking">Checking backend…</span>
  }
  if (online) {
    return <span className="status-pill status-online">Backend online</span>
  }
  return <span className="status-pill status-offline">Backend offline</span>
}
