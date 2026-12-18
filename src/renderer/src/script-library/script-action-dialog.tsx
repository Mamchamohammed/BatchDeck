import { useState, type FormEvent } from 'react'
import { Modal } from '../components/ui'
import { errorText } from '../error-text'

export function ScriptActionDialog({
  kind,
  name,
  close,
  confirm
}: {
  kind: 'rename' | 'delete'
  name: string
  close: () => void
  confirm: (newName: string) => Promise<void>
}): React.JSX.Element {
  const [value, setValue] = useState(name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const renaming = kind === 'rename'
  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const trimmed = value.trim()
      await confirm(/\.bat$/i.test(trimmed) ? trimmed : `${trimmed}.bat`)
    } catch (failure) {
      setError(errorText(failure))
      setBusy(false)
    }
  }
  return (
    <Modal
      title={renaming ? 'Rename script' : 'Delete script'}
      close={() => {
        if (!busy) close()
      }}
    >
      <form onSubmit={(event) => void submit(event)}>
        <div className="modal-body space-y-3">
          {renaming ? (
            <label className="field-label">
              Filename
              <input
                className="field"
                value={value}
                required
                onChange={(event) => setValue(event.target.value)}
              />
            </label>
          ) : (
            <p className="text-sm text-muted">
              <strong className="text-bright">{name}</strong> will be permanently deleted from the
              scripts folder.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
        <footer className="modal-footer">
          <button type="button" className="button button-secondary" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button
            type="submit"
            className={`button ${renaming ? 'button-primary' : 'button-danger'}`}
            disabled={busy}
          >
            {renaming ? 'Rename' : 'Delete script'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
