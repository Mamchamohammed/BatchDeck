import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { dirname, join } from 'node:path'
import type { Execution, Preferences, ScriptConfig, ScriptDraft } from '../../shared/batch'

import { encodeContents, readContents } from './script-encoding'
import { resolveScriptsDirectory } from './scripts-directory'
import {
  readState,
  stagingPath,
  stateForFolder,
  stateFileName,
  writeAtomic,
  writeState,
  type LibraryState
} from './storage'

const defaultConfig: ScriptConfig = { category: '', args: [], cwd: '' }

export function scriptKey(name: string): string {
  return name.toLowerCase()
}

function validateName(name: string): void {
  if (
    typeof name !== 'string' ||
    name.length < 5 ||
    name.length > 255 ||
    !/\.bat$/i.test(name) ||
    /[<>:"/\\|?*\p{Cc}]/u.test(name) ||
    !name.slice(0, -4).trim() ||
    /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\s*\.|$)/i.test(name)
  ) {
    throw new Error('Enter a valid Windows filename ending in .bat.')
  }
}

function isBatch(name: string): boolean {
  return /\.bat$/i.test(name)
}

export class ScriptLibrary {
  directory: string
  directoryError = ''
  readonly state: LibraryState
  private readonly statePath: string
  private files = new Map<string, string>()

  constructor(
    private readonly defaultDirectory: string,
    userData: string,
    private readonly setupDirectory?: string
  ) {
    this.statePath = join(userData, stateFileName)
    const saved = readState(this.statePath)
    const initial = setupDirectory ?? defaultDirectory
    this.directory = saved.setupDirectory === initial && saved.directory ? saved.directory : initial
    try {
      this.refresh()
    } catch {
      // Keep Settings reachable if a saved drive is disconnected or access changed.
      this.directoryError =
        'Scripts folder unavailable. Reconnect it and refresh, or choose another folder in Settings.'
    }
    this.state = stateForFolder(saved, this.directory, defaultDirectory, initial)
  }

  refresh(): void {
    this.loadDirectory(this.directory)
  }

  changeDirectory(path = this.defaultDirectory): void {
    this.loadDirectory(path, true)
  }

  private loadDirectory(path: string, persist = false): void {
    const directory = resolveScriptsDirectory(
      path,
      this.defaultDirectory,
      this.setupDirectory !== undefined
    )
    const files = new Map(
      readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isFile() && isBatch(entry.name))
        .map(({ name }) => [scriptKey(name), name])
    )
    if (persist) {
      this.commit(
        stateForFolder(
          this.state,
          directory,
          this.defaultDirectory,
          this.setupDirectory ?? this.defaultDirectory
        )
      )
    }
    this.directory = directory
    this.files = files
    this.directoryError = ''
  }

  names(): string[] {
    return [...this.files.values()].sort((left, right) => left.localeCompare(right))
  }

  config(name: string): ScriptConfig {
    return this.state.configs[scriptKey(name)] ?? defaultConfig
  }

  path(name: string): string {
    validateName(name)
    const actualName = this.files.get(scriptKey(name))
    if (!actualName) throw new Error('Script could not be found. Refresh the script list.')
    const path = join(this.directory, actualName)
    if (
      !existsSync(path) ||
      !lstatSync(path).isFile() ||
      dirname(realpathSync(path)) !== this.directory
    ) {
      throw new Error('The script must be a regular file in the scripts folder.')
    }
    return path
  }

  read(name: string): ScriptDraft {
    const contents = readContents(readFileSync(this.path(name)))
    return { name: this.files.get(scriptKey(name))!, contents, ...this.config(name) }
  }

  save(draft: ScriptDraft, editing: boolean): void {
    if (this.directoryError) throw new Error(this.directoryError)
    const { name, contents, category, args, cwd } = draft
    validateName(name)
    const key = scriptKey(name)
    let rollback: () => void = () => {}
    const executions = { ...this.state.executions }
    if (editing) {
      const path = this.path(name)
      const original = readFileSync(path)
      if (readContents(original).replace(/\r\n|\r/g, '\n') !== contents.replace(/\r\n|\r/g, '\n')) {
        writeAtomic(path, encodeContents(contents, original))
        rollback = () => writeAtomic(path, original)
      }
    } else {
      this.checkAvailable(name)
      const path = join(this.directory, name)
      writeFileSync(path, encodeContents(contents), { flag: 'wx' })
      rollback = () => unlinkSync(path)
      delete executions[key]
    }
    this.commit(
      {
        ...this.state,
        configs: {
          ...this.state.configs,
          [key]: { category: category.trim(), args, cwd: cwd.trim() }
        },
        executions
      },
      rollback
    )
    this.files.set(key, this.files.get(key) ?? name)
  }

  rename(name: string, newName: string): void {
    const source = this.path(name)
    validateName(newName)
    const oldKey = scriptKey(name)
    const newKey = scriptKey(newName)
    if (oldKey !== newKey) this.checkAvailable(newName)
    const target = join(this.directory, newName)
    if (source === target) return
    renameSync(source, target)
    const configs = { ...this.state.configs }
    const executions = { ...this.state.executions }
    if (oldKey !== newKey) {
      delete configs[newKey]
      delete executions[newKey]
      if (configs[oldKey]) configs[newKey] = configs[oldKey]
      if (executions[oldKey]) executions[newKey] = executions[oldKey]
      delete configs[oldKey]
      delete executions[oldKey]
    }
    this.commit({ ...this.state, configs, executions }, () => renameSync(target, source))
    this.files.delete(oldKey)
    this.files.set(newKey, newName)
  }

  delete(name: string): void {
    const path = this.path(name)
    const pending = stagingPath(path)
    renameSync(path, pending)
    const key = scriptKey(name)
    const configs = { ...this.state.configs }
    const executions = { ...this.state.executions }
    delete configs[key]
    delete executions[key]
    this.commit({ ...this.state, configs, executions }, () => renameSync(pending, path))
    this.files.delete(key)
    try {
      unlinkSync(pending)
    } catch (error) {
      console.error('Could not remove the staged batch file:', error)
    }
  }

  setPreferences(preferences: Preferences): void {
    this.commit({ ...this.state, preferences })
  }

  lastExecution(name: string): Execution | null {
    return this.state.executions[scriptKey(name)] ?? null
  }

  recordExecution(name: string, execution: Execution): void {
    this.state.executions[scriptKey(name)] = execution
    if (execution.status === 'Failed') this.state.failedExecutions++
    writeState(this.statePath, this.state)
  }

  private commit(state: LibraryState, rollback?: () => void): void {
    try {
      writeState(this.statePath, state)
    } catch (error) {
      rollback?.()
      throw error
    }
    Object.assign(this.state, state)
  }

  private checkAvailable(name: string): void {
    const key = scriptKey(name)
    if (readdirSync(this.directory).some((entry) => scriptKey(entry) === key)) {
      throw new Error('A file with that name already exists.')
    }
  }
}
