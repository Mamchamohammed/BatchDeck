import { Icon, type IconName } from '../components/ui'

export function ExecutionSummary({
  total,
  running,
  failed
}: {
  total: number
  running: number
  failed: number
}): React.JSX.Element {
  return (
    <div className="stats" aria-label="Execution overview">
      <Stat icon="file" label="Total scripts" value={total} tone="violet" />
      <Stat icon="activity" label="Running now" value={running} tone="green" />
      <Stat icon="warning" label="Failed executions" value={failed} tone="red" />
    </div>
  )
}

function Stat({
  icon,
  label,
  value,
  tone
}: {
  icon: IconName
  label: string
  value: number
  tone: string
}): React.JSX.Element {
  return (
    <div className="panel stat-card">
      <div className="stat-label">
        <span className={`stat-icon ${tone}`}>
          <Icon name={icon} />
        </span>
        {label}
      </div>
      <strong className="stat-value">{value.toLocaleString()}</strong>
    </div>
  )
}
