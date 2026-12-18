import { Icon } from '../components/ui'
import type { Section } from './sidebar'

export function PageHeader({
  section,
  ready,
  refreshing,
  refresh,
  createScript
}: {
  section: Section
  ready: boolean
  refreshing: boolean
  refresh: () => void
  createScript: () => void
}): React.JSX.Element {
  return (
    <header className="page-heading">
      <div>
        <h1>{section}</h1>
        <p>
          {section === 'Overview'
            ? 'Run and manage Windows batch scripts.'
            : section === 'Scripts'
              ? 'Find, organize, and run scripts from your local library.'
              : 'Manage the scripts folder and terminal preferences.'}
        </p>
      </div>
      {section !== 'Settings' && (
        <div className="page-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={refresh}
            disabled={refreshing || !ready}
          >
            <Icon name="refresh" /> <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={createScript}
            disabled={!ready}
          >
            <Icon name="plus" /> New script
          </button>
        </div>
      )}
    </header>
  )
}
