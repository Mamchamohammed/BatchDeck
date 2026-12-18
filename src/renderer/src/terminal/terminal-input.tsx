import { useId, useRef, useState } from 'react'
import { maxScriptInputLength, type ScriptInputMode } from '../../../shared/batch'
import { errorText } from '../error-text'

export function TerminalInput({ name, runId }: { name: string; runId: string }): React.JSX.Element {
  const [value, setValue] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const helpId = useId()

  async function send(mode: ScriptInputMode): Promise<void> {
    if (sending) return
    input.current?.focus()
    setSending(true)
    setError('')
    try {
      await window.batch.sendInput(name, runId, value, mode)
      setValue('')
    } catch (failure) {
      setError(errorText(failure))
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      className="terminal-input"
      onSubmit={(event) => {
        event.preventDefault()
        void send('line')
      }}
    >
      <div className="terminal-input-row">
        <input
          ref={input}
          className="field terminal-input-field"
          aria-label="Script input"
          aria-describedby={helpId}
          autoComplete="off"
          spellCheck={false}
          maxLength={maxScriptInputLength}
          placeholder="Type a response and press Enter"
          readOnly={sending}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <div className="flex gap-2">
          <button type="submit" className="button button-primary" disabled={sending}>
            Send line
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={sending}
            onClick={() => void send('key')}
          >
            Send key
          </button>
        </div>
      </div>
      <p id={helpId} className="text-xs text-muted">
        Use Send key for single-key prompts. Leave the field empty to send Enter.
      </p>
      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
