import { execFile, spawn, type ChildProcessByStdio } from 'node:child_process'
import { statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Readable, Writable } from 'node:stream'
import { promisify } from 'node:util'
import type { ScriptConfig } from '../../shared/batch'
import { scriptCodePage, type ScriptCodePage } from './script-encoding'

const execFileAsync = promisify(execFile)
const systemDirectory = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32')

export type BatchChild = ChildProcessByStdio<Writable, Readable, Readable>

export function validateArguments(args: string[]): void {
  if (args.some((arg) => /["\p{Cc}]/u.test(arg))) {
    throw new Error(
      'Enter one argument per line. Double quotes and control characters are unsupported.'
    )
  }
}

export function launchScript(
  file: string,
  directory: string,
  config: ScriptConfig
): { child: BatchChild; codePage: ScriptCodePage } {
  const codePage = scriptCodePage(file)
  const cwd = resolve(directory, config.cwd || '.')
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error('The working directory does not exist or is not a folder.')
  }
  if (cwd.startsWith('\\\\'))
    throw new Error('Choose a local or mapped working directory for cmd.exe.')
  validateArguments(config.args)

  // Expand single-pass environment variables inside quotes. Values never become command syntax.
  const env = {
    ...process.env,
    BATCH_DASHBOARD_FILE: file,
    BATCH_DASHBOARD_CHCP: join(systemDirectory, 'chcp.com')
  }
  const args = config.args.map((value, index) => {
    if (!value) return '""'
    const variable = `BATCH_DASHBOARD_ARG_${index}`
    env[variable] = value
    return `"%${variable}%"`
  })
  const estimatedLength =
    file.length + config.args.reduce((total, arg) => total + arg.length + 3, 0)
  const command = ['"%BATCH_DASHBOARD_FILE%"', ...args].join(' ')
  if (estimatedLength > 8000 || command.length > 8000) {
    throw new Error('The script path and arguments exceed the Windows command length limit.')
  }
  const child = spawn(
    join(systemDirectory, 'cmd.exe'),
    ['/d', '/s', '/v:off', '/c', `""%BATCH_DASHBOARD_CHCP%" ${codePage} >nul & ${command}"`],
    {
      cwd,
      env,
      windowsHide: true,
      windowsVerbatimArguments: true,
      stdio: ['pipe', 'pipe', 'pipe']
    }
  )
  // A script can close stdin independently of the process. Writes report their own errors.
  child.stdin.on('error', () => {})
  return { child, codePage }
}

export async function writeProcessInput(child: BatchChild, input: Buffer): Promise<void> {
  const { stdin } = child
  if (child.exitCode !== null || child.signalCode !== null || !stdin.writable) {
    throw new Error('This script is no longer accepting input.')
  }
  if (stdin.writableNeedDrain) throw new Error('Wait for the script to read the previous input.')

  await new Promise<void>((resolve, reject) => {
    stdin.write(input, (error) => {
      if (error) reject(new Error('This script closed its input before accepting the response.'))
      else resolve()
    })
  })
}

export function watchProcess(
  child: BatchChild,
  complete: (code: number | null, error?: string) => void
): void {
  let error: string | undefined
  let exitTimer: NodeJS.Timeout | undefined
  let finalized = false
  const finalize = (code: number | null): void => {
    if (finalized) return
    finalized = true
    clearTimeout(exitTimer)
    complete(code, error)
  }
  child.once('error', (failure) => {
    error = failure.message
  })
  child.once('exit', (code) => {
    // A script can launch independent apps that keep its output handles open.
    exitTimer = setTimeout(() => {
      child.stdout.destroy()
      child.stderr.destroy()
      finalize(code)
    }, 1000)
  })
  child.once('close', finalize)
}

export async function terminateTree(child: BatchChild): Promise<void> {
  if (child.pid && child.exitCode === null && child.signalCode === null) {
    try {
      await execFileAsync(
        join(systemDirectory, 'taskkill.exe'),
        ['/pid', String(child.pid), '/t', '/f'],
        {
          windowsHide: true,
          timeout: 4000
        }
      )
    } catch (error) {
      if (child.exitCode === null && child.signalCode === null) throw error
    }
  }
}

export async function waitForExit(done: Promise<void>): Promise<void> {
  let timer: NodeJS.Timeout | undefined
  try {
    await Promise.race([
      done,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('The process did not exit in time.')), 3000)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}
