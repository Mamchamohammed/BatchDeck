import { useEffect, useRef, useState } from 'react'
import type { Preferences, Script } from '../../../shared/batch'
import { Icon, IconButton } from '../components/ui'
import { ExecutionDuration, Status } from '../components/execution-status'
import { TerminalInput } from './terminal-input'
import { useScriptOutput } from './use-script-output'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

export function Terminal({
  script,
  supportsScriptInput,
  preferences,
  onError
}: {
  script?: Script
  supportsScriptInput: boolean
  preferences: Preferences
  onError: (error: unknown) => void
}): React.JSX.Element {
  const execution = script?.execution
  const runId = execution?.id
  const name = script?.name
  const output = useScriptOutput(name, runId, onError)
  const [copied, setCopied] = useState(false)
  const [stream, setStream] = useState('all')
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = viewport.current
    if (element && preferences.autoScroll) element.scrollTop = element.scrollHeight
  }, [output, preferences.autoScroll, stream])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const chunks = output?.chunks.filter((chunk) => stream === 'all' || stream === chunk.stream) ?? []
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(chunks.map(({ text }) => text).join(''))
      setCopied(true)
    } catch (error) {
      onError(error)
    }
  }

  return (
    <section className="panel terminal-panel" aria-labelledby="terminal-title">
      <header className="terminal-header">
        <div className="flex min-w-0 items-center gap-2.5">
          <Icon name="terminal" className="text-accent" />
          <h2 id="terminal-title" className="section-title">
            Terminal output
          </h2>
          {script && (
            <span className="terminal-filename" title={script.name}>
              {script.name}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {copied && (
            <span role="status" className="text-xs text-success">
              Copied
            </span>
          )}
          <label className="select-field terminal-select">
            <select
              aria-label="Output stream"
              value={stream}
              onChange={(event) => setStream(event.target.value)}
            >
              <option value="all">All output</option>
              <option value="stdout">stdout</option>
              <option value="stderr">stderr</option>
            </select>
            <Icon name="arrow" />
          </label>
          <IconButton
            icon="copy"
            label="Copy terminal output"
            onClick={() => void copy()}
            disabled={!chunks.length}
          />
        </div>
      </header>
      <div ref={viewport} className="terminal-viewport" tabIndex={0} aria-label="Execution output">
        {output?.discarded && (
          <div className="mb-2 text-xs text-muted">Earlier output was trimmed.</div>
        )}
        {chunks.length ? (
          <pre
            className={
              preferences.wrapOutput
                ? 'whitespace-pre-wrap [overflow-wrap:anywhere]'
                : 'whitespace-pre'
            }
          >
            {chunks.map((chunk) => (
              <span
                key={chunk.sequence}
                className={chunk.stream === 'stderr' ? 'text-danger' : undefined}
              >
                {chunk.text}
              </span>
            ))}
          </pre>
        ) : (
          <div className="terminal-empty">
            <span className="text-accent" aria-hidden="true">
              &gt;_
            </span>{' '}
            {execution?.status === 'Running'
              ? 'Waiting for output…'
              : execution && stream !== 'all'
                ? `No ${stream} output.`
                : execution
                  ? 'No output available.'
                  : 'Run a script to see its output here.'}
          </div>
        )}
      </div>
      {supportsScriptInput && name && execution?.status === 'Running' && !script?.stopping && (
        <TerminalInput name={name} runId={execution.id} />
      )}
      <footer className="terminal-footer">
        {execution ? (
          <Status status={execution.status} stopping={script?.stopping} />
        ) : (
          <span className="terminal-idle">Idle</span>
        )}
        <dl>
          <dt>Started</dt>
          <dd>{execution ? dateFormat.format(execution.startedAt) : '—'}</dd>
        </dl>
        <dl>
          <dt>Duration</dt>
          <dd>
            <ExecutionDuration execution={execution} />
          </dd>
        </dl>
        <dl>
          <dt>Exit code</dt>
          <dd>{execution?.exitCode ?? '—'}</dd>
        </dl>
      </footer>
    </section>
  )
}
