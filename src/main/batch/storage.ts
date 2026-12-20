import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Execution, Preferences, ScriptConfig } from '../../shared/batch'

export const stateFileName = 'batch-dashboard.json'
const seedMarkerName = '.batch-scripts-initialized'

export function findLegacyProfile(appData: string, userData: string): string | undefined {
  const legacy = join(appData, 'multi-tools')
  const hasBatchData = (directory: string): boolean =>
    [stateFileName, seedMarkerName, 'scripts'].some((entry) => existsSync(join(directory, entry)))
  return !hasBatchData(userData) && hasBatchData(legacy) ? legacy : undefined
}

export interface FolderState {
  configs: Record<string, ScriptConfig>
  executions: Record<string, Execution>
  failedExecutions: number
}

export interface LibraryState extends FolderState {
  directory?: string
  setupDirectory?: string
  otherFolders?: Record<string, FolderState>
  preferences: Preferences
}

export function stateForFolder(
  state: LibraryState,
  directory: string,
  defaultDirectory: string,
  setupDirectory: string
): LibraryState {
  const previous = (state.directory ?? defaultDirectory).toLowerCase()
  const next = directory.toLowerCase()
  const otherFolders = { ...state.otherFolders }
  const { configs, executions, failedExecutions } = state
  otherFolders[previous] = { configs, executions, failedExecutions }
  const folder = otherFolders[next] ?? { configs: {}, executions: {}, failedExecutions: 0 }
  delete otherFolders[next]
  return { ...folder, directory, setupDirectory, otherFolders, preferences: state.preferences }
}

export function stagingPath(file: string): string {
  return join(dirname(file), `.batch-${randomUUID()}.tmp`)
}

export function writeAtomic(file: string, contents: string | Buffer): void {
  const pending = stagingPath(file)
  try {
    writeFileSync(pending, contents, { flag: 'wx' })
    renameSync(pending, file)
  } finally {
    rmSync(pending, { force: true })
  }
}

export function readState(file: string): LibraryState {
  const initial: LibraryState = {
    configs: {},
    executions: {},
    failedExecutions: 0,
    preferences: { theme: 'dark', wrapOutput: true, autoScroll: true }
  }
  const stored: Partial<Omit<LibraryState, 'preferences'>> & {
    preferences?: Partial<Preferences>
  } = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  return {
    ...initial,
    ...stored,
    preferences: {
      ...initial.preferences,
      ...stored.preferences,
      theme: stored.preferences?.theme === 'light' ? 'light' : 'dark'
    }
  }
}

export function writeState(file: string, state: LibraryState): void {
  mkdirSync(dirname(file), { recursive: true })
  writeAtomic(file, JSON.stringify(state, null, 2))
}
