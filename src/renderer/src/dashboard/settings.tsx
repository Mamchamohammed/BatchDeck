import { useState } from 'react'
import type { Preferences } from '../../../shared/batch'
import { Icon } from '../components/ui'

export function Settings({
  directory,
  running,
  reportError,
  dismissError,
  preferences,
  saving,
  updatePreferences,
  openFolder
}: {
  directory: string
  running: boolean
  reportError: (failure: unknown) => void
  dismissError: () => void
  preferences: Preferences
  saving: boolean
  updatePreferences: (preferences: Preferences) => void
  openFolder: () => void
}): React.JSX.Element {
  const [choosing, setChoosing] = useState(false)

  async function changeFolder(action: 'choose' | 'reset'): Promise<void> {
    setChoosing(true)
    dismissError()
    try {
      await window.batch.changeFolder(action)
    } catch (failure) {
      reportError(failure)
    } finally {
      setChoosing(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel settings-panel" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className="section-title">
          Appearance
        </h2>
        <label className="setting-row">
          <span>Theme</span>
          <span className="select-field">
            <select
              value={preferences.theme}
              disabled={saving}
              onChange={(event) =>
                updatePreferences({
                  ...preferences,
                  theme: event.target.value === 'light' ? 'light' : 'dark'
                })
              }
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
            <Icon name="arrow" />
          </span>
        </label>
      </section>
      <section className="panel settings-panel" aria-labelledby="folder-heading">
        <h2 id="folder-heading" className="section-title">
          Scripts folder
        </h2>
        <div className="setting-row">
          <code>{directory}</code>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="button button-primary"
            disabled={running || choosing}
            onClick={() => void changeFolder('choose')}
          >
            Change folder
          </button>
          <button type="button" className="button button-secondary" onClick={openFolder}>
            <Icon name="folder" /> Open folder
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={running || choosing}
            onClick={() => void changeFolder('reset')}
          >
            Use default
          </button>
        </div>
        <p className="text-xs text-muted">
          {running
            ? 'Stop all running scripts to change folders.'
            : 'Switching folders leaves your files in place. The default is the scripts folder inside the app folder.'}
        </p>
      </section>
      <section className="panel settings-panel" aria-labelledby="preferences-heading">
        <h2 id="preferences-heading" className="section-title">
          Terminal preferences
        </h2>
        <label className="setting-row">
          <span>Wrap long lines</span>
          <input
            type="checkbox"
            checked={preferences.wrapOutput}
            disabled={saving}
            onChange={(event) =>
              updatePreferences({
                ...preferences,
                wrapOutput: event.target.checked
              })
            }
          />
        </label>
        <label className="setting-row">
          <span>Scroll to new output</span>
          <input
            type="checkbox"
            checked={preferences.autoScroll}
            disabled={saving}
            onChange={(event) =>
              updatePreferences({
                ...preferences,
                autoScroll: event.target.checked
              })
            }
          />
        </label>
      </section>
    </div>
  )
}
