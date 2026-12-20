import { randomUUID } from 'node:crypto'
import {
  maxScriptInputLength,
  type Execution,
  type ScriptInputMode,
  type ScriptOutput
} from '../../shared/batch'
import { ExecutionOutput } from './execution-output'
import { encodeForCodePage, type ScriptCodePage } from './script-encoding'
import { ScriptLibrary, scriptKey } from './script-library'
import {
  launchScript,
  terminateTree,
  waitForExit,
  watchProcess,
  writeProcessInput,
  type BatchChild
} from './windows-process'

interface ActiveRun {
  name: string
  execution: Execution
  child: BatchChild
  codePage: ScriptCodePage
  done: Promise<void>
  stopping?: Promise<void>
  stopRequested: boolean
}

export class ScriptRunner {
  private readonly active = new Map<string, ActiveRun>()
  private readonly logs = new Map<string, ExecutionOutput>()
  private shuttingDown = false

  constructor(
    private readonly library: ScriptLibrary,
    private readonly changed: () => void,
    private readonly outputChanged: (output: ScriptOutput) => void
  ) {}

  execution(name: string): Execution | null {
    const key = scriptKey(name)
    return this.active.get(key)?.execution ?? this.library.lastExecution(name)
  }

  isStopping(name: string): boolean {
    const active = this.active.get(scriptKey(name))
    return active?.execution.status === 'Running' && active.stopRequested
  }

  names(): string[] {
    const names = this.library.names()
    const keys = new Set(names.map(scriptKey))
    return names.concat(
      [...this.active.values()]
        .filter(
          ({ name, execution }) => execution.status === 'Running' && !keys.has(scriptKey(name))
        )
        .map(({ name }) => name)
    )
  }

  assertIdle(name: string): void {
    if (this.active.has(scriptKey(name))) throw new Error('Stop this script before changing it.')
  }

  changeFolder(path?: string): void {
    if (this.active.size || this.shuttingDown) {
      throw new Error('Stop all running scripts before changing the scripts folder.')
    }
    this.library.changeDirectory(path)
    this.prune()
    this.changed()
  }

  output(name: string): ScriptOutput | null {
    this.prune()
    const id = this.execution(name)?.id
    const buffer = id ? this.logs.get(id) : undefined
    return buffer?.snapshot() ?? null
  }

  prune(): void {
    const current = new Set([
      ...this.library.names().map((name) => this.execution(name)?.id),
      ...[...this.active.values()].map(({ execution }) => execution.id)
    ])
    for (const [id, buffer] of this.logs) {
      if (current.has(id)) continue
      buffer.dispose()
      this.logs.delete(id)
    }
  }

  run(name: string): void {
    if (this.shuttingDown) throw new Error('The application is closing.')
    const key = scriptKey(name)
    if (this.active.has(key)) throw new Error('This script is already running.')
    if (process.platform !== 'win32') throw new Error('Batch scripts require Windows.')

    const execution: Execution = {
      id: randomUUID(),
      status: 'Running',
      startedAt: Date.now(),
      durationMs: null,
      exitCode: null
    }
    const output = new ExecutionOutput(execution.id, this.outputChanged)
    this.logs.set(execution.id, output)

    let launched: ReturnType<typeof launchScript>
    try {
      const file = this.library.path(name)
      const config = this.library.config(name)
      launched = launchScript(file, this.library.directory, config)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      this.finish(key, execution, output, null, false, message)
      throw error
    }

    const { child, codePage } = launched
    const { promise: done, resolve: complete } = Promise.withResolvers<void>()
    const active: ActiveRun = { name, execution, child, codePage, done, stopRequested: false }
    this.active.set(key, active)
    output.capture(child, codePage)
    watchProcess(child, (code, error) => {
      if (!active.stopping) this.active.delete(key)
      try {
        this.finish(key, execution, output, code, active.stopRequested, error)
      } finally {
        complete()
      }
    })
    this.prune()
    this.changed()
  }

  async sendInput(
    name: string,
    runId: string,
    value: string,
    mode: ScriptInputMode
  ): Promise<void> {
    const run = this.active.get(scriptKey(name))
    if (
      this.shuttingDown ||
      !run ||
      run.execution.id !== runId ||
      run.stopRequested ||
      run.execution.status !== 'Running'
    ) {
      throw new Error('This script is no longer accepting input.')
    }
    if (
      value.length > maxScriptInputLength ||
      value.includes('\r') ||
      value.includes('\n') ||
      value.includes('\0')
    ) {
      throw new Error('Enter one line of text at a time.')
    }
    if (mode === 'key' && Array.from(value).length > 1) {
      throw new Error('Enter one character, or leave the field empty to send Enter.')
    }

    // Choice and pause read one key. A line ending would spill into the next prompt.
    const text = mode === 'line' ? `${value}\r\n` : value || '\r'
    await writeProcessInput(run.child, encodeForCodePage(text, run.codePage))
  }

  stop(name: string): Promise<void> {
    const key = scriptKey(name)
    const active = this.active.get(key)
    if (!active) return Promise.resolve()
    if (active.stopping) return active.stopping
    active.stopRequested = true
    active.stopping = this.terminate(key, active)
    this.changed()
    return active.stopping
  }

  async restart(name: string): Promise<void> {
    if (this.isStopping(name)) throw new Error('This script is already stopping.')
    await this.stop(name)
    this.run(name)
  }

  async shutdown(): Promise<void> {
    this.shuttingDown = true
    const results = await Promise.allSettled([...this.active.keys()].map((key) => this.stop(key)))
    for (const result of results) {
      if (result.status === 'rejected')
        console.error('Could not stop a batch process tree:', result.reason)
    }
    await Promise.all(
      [...this.active.values()].map(async (run) => {
        const { child, done } = run
        run.stopRequested = true
        child.kill()
        await waitForExit(done).catch(console.error)
      })
    )
  }

  private async terminate(key: string, active: ActiveRun): Promise<void> {
    const { child, done } = active
    try {
      await terminateTree(child)
      await waitForExit(done)
    } catch {
      active.stopRequested = false
      this.changed()
      throw new Error('Windows could not stop this process tree.')
    } finally {
      active.stopping = undefined
      if (active.execution.status !== 'Running') this.active.delete(key)
    }
  }

  private finish(
    key: string,
    execution: Execution,
    output: ExecutionOutput,
    exitCode: number | null,
    stopped: boolean,
    error?: string
  ): void {
    execution.status = stopped ? 'Stopped' : exitCode === 0 && !error ? 'Completed' : 'Failed'
    execution.exitCode = exitCode
    execution.durationMs = Math.max(0, Date.now() - execution.startedAt)
    if (error) {
      execution.error = error
      output.append('stderr', `${error}\n`)
    }
    output.flush()
    try {
      this.library.recordExecution(key, execution)
    } catch (failure) {
      console.error('Could not persist batch execution:', failure)
    }
    this.prune()
    this.changed()
  }
}
