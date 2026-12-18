import { useState, type FormEvent } from 'react'
import type { ScriptDraft } from '../../../shared/batch'
import { errorText } from '../error-text'
import { Icon, IconButton, Modal } from '../components/ui'

export function ScriptEditor({
  initial,
  editing,
  categories,
  close,
  save
}: {
  initial: ScriptDraft
  editing: boolean
  categories: string[]
  close: () => void
  save: (draft: ScriptDraft) => Promise<void>
}): React.JSX.Element {
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const update = <K extends keyof ScriptDraft>(key: K, value: ScriptDraft[K]): void => {
    setDraft((before) => ({ ...before, [key]: value }))
  }
  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault()
    if (saving) return
    const filename = editing ? draft.name : draft.name.trim()
    const name = /\.bat$/i.test(filename) ? filename : `${filename}.bat`
    setSaving(true)
    setError('')
    try {
      await save({ ...draft, name })
    } catch (failure) {
      setError(errorText(failure))
      setSaving(false)
    }
  }
  return (
    <Modal
      title={editing ? 'Edit script' : 'New script'}
      close={() => {
        if (!saving) close()
      }}
      wide
    >
      <form onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-col">
        <div className="modal-body space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">
              Filename
              <input
                className="field"
                value={draft.name}
                disabled={editing}
                required
                placeholder="maintenance.bat"
                onChange={(event) => update('name', event.target.value)}
              />
            </label>
            <label className="field-label">
              Category
              <input
                className="field"
                value={draft.category}
                list="script-categories"
                placeholder="Uncategorized"
                onChange={(event) => update('category', event.target.value)}
              />
              <datalist id="script-categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </label>
          </div>
          <label className="field-label">
            Working directory
            <input
              className="field font-mono"
              value={draft.cwd}
              placeholder="Scripts folder"
              onChange={(event) => update('cwd', event.target.value)}
            />
            <span className="field-help">
              Enter an absolute path or a path relative to the scripts folder.
            </span>
          </label>
          <fieldset className="min-w-0">
            <legend className="field-label">Arguments</legend>
            <div className="mt-2 space-y-2">
              {draft.args.map((argument, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    className="field min-w-0 flex-1 font-mono"
                    aria-label={`Argument ${index + 1}`}
                    value={argument}
                    placeholder={`Argument ${index + 1}`}
                    onChange={(event) =>
                      update(
                        'args',
                        draft.args.map((value, position) =>
                          position === index ? event.target.value : value
                        )
                      )
                    }
                  />
                  <IconButton
                    icon="close"
                    label={`Remove argument ${index + 1}`}
                    onClick={() =>
                      update(
                        'args',
                        draft.args.filter((_, position) => position !== index)
                      )
                    }
                  />
                </div>
              ))}
              <button
                className="button button-secondary"
                type="button"
                onClick={() => update('args', [...draft.args, ''])}
              >
                <Icon name="plus" /> Add argument
              </button>
            </div>
          </fieldset>
          <label className="field-label">
            Batch file contents
            <textarea
              className="field script-editor"
              value={draft.contents}
              spellCheck={false}
              wrap="off"
              onChange={(event) => update('contents', event.target.value)}
            />
          </label>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer className="modal-footer">
          <button
            type="button"
            className="button button-secondary"
            onClick={close}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save script'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
