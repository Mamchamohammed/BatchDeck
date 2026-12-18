import type { Script, ScriptStatus } from '../../../shared/batch'
import { emptyFilters, type Filters } from './filters'
import { ExecutionDuration, Status } from '../components/execution-status'
import { Icon, IconButton } from '../components/ui'

const statuses: ScriptStatus[] = ['Running', 'Stopped', 'Failed', 'Completed']

export type ScriptCommand = 'run' | 'stop' | 'restart' | 'edit' | 'rename' | 'delete'

export function ScriptTable({
  scripts,
  categories,
  filters,
  setFilters,
  selection,
  select,
  command,
  pending
}: {
  scripts: Script[]
  categories: string[]
  filters: Filters
  setFilters: (filters: Filters) => void
  selection: string
  select: (name: string) => void
  command: (command: ScriptCommand, name: string) => void
  pending: ReadonlySet<string>
}): React.JSX.Element {
  const filtered = scripts.filter((script) => {
    const category = script.category || 'Uncategorized'
    return (
      `${script.name} ${category}`.toLowerCase().includes(filters.query.trim().toLowerCase()) &&
      (!filters.status || filters.status === (script.execution?.status ?? 'Stopped')) &&
      (!filters.category || filters.category === category)
    )
  })
  return (
    <section className="panel" aria-labelledby="script-library">
      <header className="library-header">
        <div className="flex items-center gap-2.5">
          <h2 id="script-library" className="section-title">
            Scripts
          </h2>
          <span className="count" title={`${filtered.length} of ${scripts.length} scripts`}>
            {filtered.length}
          </span>
        </div>
        <div className="library-filters">
          <label className="search-field">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Search scripts"
              placeholder="Search scripts…"
              value={filters.query}
              onChange={(event) => setFilters({ ...filters, query: event.target.value })}
            />
          </label>
          <label className="select-field">
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(event) => setFilters({ ...filters, category: event.target.value })}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            <Icon name="arrow" />
          </label>
          <label className="select-field">
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            >
              <option value="">All statuses</option>
              {statuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
            <Icon name="arrow" />
          </label>
        </div>
      </header>
      {filtered.length ? (
        <div role="table" aria-label="Batch scripts">
          <div className="script-grid script-head" role="row">
            <span role="columnheader">Script name</span>
            <span role="columnheader" className="category-cell">
              Category
            </span>
            <span role="columnheader">Status</span>
            <span role="columnheader" className="duration-cell">
              Duration
            </span>
            <span role="columnheader" className="text-right">
              Actions
            </span>
          </div>
          {filtered.map((script) => {
            const key = script.name.toLowerCase()
            const status = script.execution?.status ?? 'Stopped'
            const running = status === 'Running'
            const locked = pending.has(key) || script.stopping
            return (
              <div
                className={`script-grid script-row ${selection.toLowerCase() === key ? 'script-selected' : ''}`}
                key={key}
                role="row"
              >
                <div className="min-w-0" role="cell">
                  <button
                    type="button"
                    className="script-name"
                    onClick={() => select(script.name)}
                    aria-pressed={selection.toLowerCase() === key}
                    title={script.name}
                  >
                    <span className="file-icon">
                      <Icon name="terminal" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate">{script.name}</span>
                      <span className="compact-category">{script.category || 'Uncategorized'}</span>
                    </span>
                  </button>
                </div>
                <div
                  role="cell"
                  className="category-cell truncate text-muted"
                  title={script.category || 'Uncategorized'}
                >
                  {script.category || 'Uncategorized'}
                </div>
                <div role="cell">
                  <Status status={status} stopping={script.stopping} />
                </div>
                <div
                  role="cell"
                  className="duration-cell font-mono text-xs text-muted tabular-nums"
                >
                  <ExecutionDuration execution={script.execution} />
                </div>
                <div role="cell" className="flex items-center justify-end gap-1">
                  <IconButton
                    icon={running ? 'stop' : 'play'}
                    label={`${running ? 'Stop' : 'Run'} ${script.name}`}
                    tone={running ? 'stop-action' : 'run-action'}
                    disabled={locked}
                    onClick={() => command(running ? 'stop' : 'run', script.name)}
                  />
                  <IconButton
                    icon="refresh"
                    label={`Restart ${script.name}`}
                    disabled={locked}
                    onClick={() => command('restart', script.name)}
                  />
                  <details className="script-menu">
                    <summary
                      className="icon-button"
                      aria-label={`Manage ${script.name}`}
                      title={`Manage ${script.name}`}
                    >
                      <Icon name="more" />
                    </summary>
                    <div className="menu-items">
                      {(['edit', 'rename', 'delete'] as const).map((action) => (
                        <button
                          key={action}
                          type="button"
                          disabled={locked || running}
                          onClick={(event) => {
                            event.currentTarget.closest('details')?.removeAttribute('open')
                            command(action, script.name)
                          }}
                          className={action === 'delete' ? 'text-danger' : ''}
                        >
                          <Icon name={action} />
                          {action[0].toUpperCase() + action.slice(1)}
                        </button>
                      ))}
                    </div>
                  </details>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="empty-library">
          <span className="file-icon">
            <Icon name="folder" />
          </span>
          <p>{scripts.length ? 'No scripts match your filters.' : 'No batch scripts found.'}</p>
          {scripts.length ? (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setFilters(emptyFilters)}
            >
              Clear filters
            </button>
          ) : (
            <span className="text-xs text-muted">
              Create a script or add a .bat file to the scripts folder.
            </span>
          )}
        </div>
      )}
    </section>
  )
}
