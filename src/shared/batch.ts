export type ScriptStatus = 'Running' | 'Stopped' | 'Failed' | 'Completed'
export type ScriptInputMode = 'line' | 'key'
export const maxScriptInputLength = 8192

export interface ScriptConfig {
  category: string
  args: string[]
  cwd: string
}

export interface Execution {
  id: string
  status: ScriptStatus
  startedAt: number
  durationMs: number | null
  exitCode: number | null
  error?: string
}

export interface Script extends ScriptConfig {
  name: string
  execution: Execution | null
  stopping: boolean
}

export interface Preferences {
  theme: 'dark' | 'light'
  wrapOutput: boolean
  autoScroll: boolean
}

export interface Dashboard {
  revision: number
  supportsScriptInput: boolean
  directory: string
  directoryError: string
  scripts: Script[]
  failedExecutions: number
  preferences: Preferences
}

export interface ScriptDraft extends ScriptConfig {
  name: string
  contents: string
}

export interface OutputChunk {
  sequence: number
  stream: 'stdout' | 'stderr'
  text: string
}

export interface ScriptOutput {
  runId: string
  chunks: OutputChunk[]
  discarded: boolean
}

export const channels = {
  list: 'batch:list',
  refresh: 'batch:refresh',
  read: 'batch:read',
  save: 'batch:save',
  rename: 'batch:rename',
  delete: 'batch:delete',
  run: 'batch:run',
  stop: 'batch:stop',
  restart: 'batch:restart',
  sendInput: 'batch:send-input',
  output: 'batch:output',
  preferences: 'batch:preferences',
  openFolder: 'batch:open-folder',
  changeFolder: 'batch:change-folder',
  changed: 'batch:changed',
  outputChanged: 'batch:output-changed'
} as const

export interface BatchApi {
  list(): Promise<Dashboard>
  refresh(): Promise<void>
  read(name: string): Promise<ScriptDraft>
  save(draft: ScriptDraft, editing: boolean): Promise<void>
  rename(name: string, newName: string): Promise<void>
  delete(name: string): Promise<void>
  run(name: string): Promise<void>
  stop(name: string): Promise<void>
  restart(name: string): Promise<void>
  sendInput(name: string, runId: string, value: string, mode: ScriptInputMode): Promise<void>
  output(name: string): Promise<ScriptOutput | null>
  preferences(preferences: Preferences): Promise<void>
  openFolder(): Promise<void>
  changeFolder(action: 'choose' | 'reset'): Promise<void>
  onChanged(callback: (dashboard: Dashboard) => void): () => void
  onOutput(callback: (output: ScriptOutput) => void): () => void
}
