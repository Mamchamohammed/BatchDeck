import { Icon, IconButton } from './components/ui'
import { ExecutionSummary } from './dashboard/execution-summary'
import { PageHeader } from './dashboard/page-header'
import { Settings } from './dashboard/settings'
import { Sidebar } from './dashboard/sidebar'
import { useDashboard } from './dashboard/use-dashboard'
import { ScriptActionDialog } from './script-library/script-action-dialog'
import { ScriptEditor } from './script-library/script-editor'
import { ScriptTable } from './script-library/script-table'
import { Terminal } from './terminal/terminal'

export default function App(): React.JSX.Element {
  const view = useDashboard()
  const { dashboard, section, selected, dialog, error } = view

  return (
    <div className="app-shell">
      <Sidebar
        section={section}
        navigate={view.navigate}
        directory={dashboard?.directory}
        openFolder={view.openFolder}
      />

      <main className="workspace">
        <PageHeader
          section={section}
          ready={Boolean(dashboard)}
          refreshing={view.refreshing}
          refresh={() => void view.refresh()}
          createScript={view.createScript}
        />

        {dashboard?.directoryError && (
          <div className="error-banner" role="alert">
            <Icon name="warning" />
            <span>{dashboard.directoryError}</span>
          </div>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <Icon name="warning" />
            <span>{error}</span>
            <IconButton icon="close" label="Dismiss error" onClick={view.dismissError} />
          </div>
        )}

        {dashboard && !dashboard.supportsScriptInput && (
          <div className="error-banner" role="status">
            <Icon name="warning" />
            <span>
              Restart BatchDeck before running scripts that prompt for input. This window is
              connected to an older background process.
            </span>
          </div>
        )}

        {!dashboard ? (
          <p className="text-sm text-muted" role="status">
            {error ? 'The dashboard could not load.' : 'Loading scripts…'}
          </p>
        ) : section === 'Settings' ? (
          <Settings
            directory={dashboard.directory}
            running={view.running > 0}
            reportError={view.reportError}
            dismissError={view.dismissError}
            preferences={dashboard.preferences}
            saving={view.savingPrefs}
            updatePreferences={(preferences) => void view.updatePreferences(preferences)}
            openFolder={view.openFolder}
          />
        ) : (
          <div className="dashboard-content">
            {section === 'Overview' && (
              <ExecutionSummary
                total={dashboard.scripts.length}
                running={view.running}
                failed={dashboard.failedExecutions}
              />
            )}
            <ScriptTable
              scripts={dashboard.scripts}
              categories={view.categoryFilters}
              filters={view.filters}
              setFilters={view.setFilters}
              selection={selected?.name ?? ''}
              select={view.setSelection}
              command={(action, name) => void view.command(action, name)}
              pending={view.pending}
            />
            <Terminal
              key={selected?.execution?.id ?? selected?.name ?? 'empty'}
              script={selected}
              supportsScriptInput={dashboard.supportsScriptInput}
              preferences={dashboard.preferences}
              onError={view.reportError}
            />
          </div>
        )}
      </main>

      {dialog?.type === 'editor' && (
        <ScriptEditor
          initial={dialog.draft}
          editing={dialog.editing}
          categories={view.categories}
          close={view.closeDialog}
          save={(draft) => view.saveScript(draft, dialog.editing)}
        />
      )}
      {(dialog?.type === 'rename' || dialog?.type === 'delete') && (
        <ScriptActionDialog
          kind={dialog.type}
          name={dialog.name}
          close={view.closeDialog}
          confirm={(newName) => view.confirmScriptAction(dialog.type, dialog.name, newName)}
        />
      )}
    </div>
  )
}
