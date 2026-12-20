import { dialog, ipcMain, nativeTheme, shell, type BrowserWindow } from 'electron'
import { channels, type Dashboard, type Preferences, type ScriptDraft } from '../../shared/batch'
import { ScriptLibrary } from './script-library'
import { ScriptRunner } from './script-runner'
import { validateArguments } from './windows-process'

function string(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`${field} must be text.`)
  return value
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid request.')
  return value as Record<string, unknown>
}

function boolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Invalid setting.')
  return value
}

function readDraft(value: unknown): ScriptDraft {
  const draft = object(value)
  if (!Array.isArray(draft.args)) throw new Error('Invalid argument list.')
  const args = draft.args.map((arg) => string(arg, 'Argument'))
  validateArguments(args)
  const cwd = string(draft.cwd, 'Working directory')
  if (cwd.includes('\0')) throw new Error('Invalid working directory.')
  return {
    name: string(draft.name, 'Name'),
    contents: string(draft.contents, 'Script'),
    category: string(draft.category, 'Category'),
    args,
    cwd
  }
}

export function registerBatchIpc(
  library: ScriptLibrary,
  window: () => BrowserWindow | null,
  rendererUrl: string
): ScriptRunner {
  let revision = 0
  const send = (channel: string, data: unknown): void => {
    const current = window()
    if (current && !current.isDestroyed() && !current.webContents.isDestroyed()) {
      current.webContents.send(channel, data)
    }
  }
  const snapshot = (): Dashboard => ({
    revision,
    supportsScriptInput: true,
    directory: library.directory,
    directoryError: library.directoryError,
    scripts: runner.names().map((name) => ({
      name,
      ...library.config(name),
      execution: runner.execution(name),
      stopping: runner.isStopping(name)
    })),
    failedExecutions: library.state.failedExecutions,
    preferences: library.state.preferences
  })
  const changed = (): void => {
    revision++
    send(channels.changed, snapshot())
  }
  const runner = new ScriptRunner(library, changed, (output) =>
    send(channels.outputChanged, output)
  )

  const register = (channel: string, handle: (...args: unknown[]) => unknown): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      const current = window()
      const frame = event.senderFrame
      if (
        !current ||
        current.isDestroyed() ||
        event.sender !== current.webContents ||
        !frame ||
        frame !== event.sender.mainFrame ||
        frame.url.split('#')[0] !== rendererUrl
      ) {
        throw new Error('Untrusted script manager request.')
      }
      return handle(...args)
    })
  }

  register(channels.list, snapshot)
  register(channels.refresh, () => {
    library.refresh()
    runner.prune()
    changed()
  })
  register(channels.read, (value) => library.read(string(value, 'Name')))
  register(channels.save, (value, editing) => {
    const draft = readDraft(value)
    runner.assertIdle(draft.name)
    library.save(draft, boolean(editing))
    runner.prune()
    changed()
  })
  register(channels.rename, (value, newName) => {
    const name = string(value, 'Name')
    runner.assertIdle(name)
    runner.assertIdle(string(newName, 'New name'))
    library.rename(name, string(newName, 'New name'))
    runner.prune()
    changed()
  })
  register(channels.delete, (value) => {
    const name = string(value, 'Name')
    runner.assertIdle(name)
    library.delete(name)
    runner.prune()
    changed()
  })
  register(channels.run, (value) => runner.run(string(value, 'Name')))
  register(channels.stop, (value) => runner.stop(string(value, 'Name')))
  register(channels.restart, (value) => runner.restart(string(value, 'Name')))
  register(channels.sendInput, (name, runId, value, mode) => {
    if (mode !== 'line' && mode !== 'key') throw new Error('Invalid script input mode.')
    return runner.sendInput(
      string(name, 'Name'),
      string(runId, 'Execution ID'),
      string(value, 'Input'),
      mode
    )
  })
  register(channels.output, (value) => runner.output(string(value, 'Name')))
  register(channels.preferences, (value) => {
    const input = object(value)
    const theme = input.theme === undefined ? library.state.preferences.theme : input.theme
    if (theme !== 'light' && theme !== 'dark') throw new Error('Invalid theme.')
    const preferences: Preferences = {
      theme,
      wrapOutput: boolean(input.wrapOutput),
      autoScroll: boolean(input.autoScroll)
    }
    library.setPreferences(preferences)
    nativeTheme.themeSource = theme
    changed()
  })
  register(channels.openFolder, async () => {
    const error = await shell.openPath(library.directory)
    if (error) throw new Error(error)
  })
  register(channels.changeFolder, async (action) => {
    if (action === 'reset') return runner.changeFolder()
    const parent = window()
    if (action !== 'choose' || !parent) throw new Error('Invalid folder selection.')
    const result = await dialog.showOpenDialog(parent, {
      title: 'Choose scripts folder',
      defaultPath: library.directoryError ? undefined : library.directory,
      properties: ['openDirectory']
    })
    if (!result.canceled && result.filePaths[0]) runner.changeFolder(result.filePaths[0])
  })
  return runner
}
