import { useEffect, useState } from 'react'
import type { Execution, ScriptStatus } from '../../../shared/batch'

export function Status({
  status,
  stopping
}: {
  status: ScriptStatus
  stopping?: boolean
}): React.JSX.Element {
  return (
    <span className={`status status-${status.toLowerCase()}`}>
      <i />
      {stopping ? 'Stopping…' : status}
    </span>
  )
}

export function ExecutionDuration({
  execution
}: {
  execution?: Execution | null
}): React.JSX.Element {
  if (execution?.status === 'Running') return <LiveDuration start={execution.startedAt} />
  return <>{execution?.durationMs != null ? duration(execution.durationMs) : '—'}</>
}

function LiveDuration({ start }: { start: number }): React.JSX.Element {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  return <>{duration(now - start)}</>
}

function duration(ms: number): string {
  const seconds = Math.floor(Math.max(0, ms) / 1000)
  if (seconds < 1) return `${Math.round(Math.max(0, ms))} ms`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  return [hours && `${hours}h`, (hours || minutes) && `${minutes}m`, `${seconds % 60}s`]
    .filter(Boolean)
    .join(' ')
}
