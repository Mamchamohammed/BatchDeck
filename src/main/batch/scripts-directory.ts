import { existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'

// NSIS writes the installation-wide choice in UTF-16LE. Settings stay per user.
export function readSetupDirectory(root: string): string {
  const file = join(root, 'scripts.path')
  if (existsSync(file)) {
    const value = readFileSync(file, 'utf16le').replace(/^\uFEFF/, '')
    if (isAbsolute(value)) return value
  }
  return join(root, 'scripts')
}

export function resolveScriptsDirectory(
  path: string,
  defaultDirectory: string,
  installed: boolean
): string {
  if (!isAbsolute(path)) throw new Error('Choose an absolute scripts folder path.')
  if (path === defaultDirectory) mkdirSync(path, { recursive: true })
  const directory = realpathSync(path)
  if (installed) {
    const root = realpathSync(dirname(defaultDirectory))
    const child = relative(root, directory)
    if (
      child !== '..' &&
      !child.startsWith('..' + sep) &&
      !isAbsolute(child) &&
      child.toLowerCase() !== 'scripts'
    ) {
      throw new Error(
        'Choose a folder outside the application directory or use the default scripts folder. Updates remove other application files.'
      )
    }
  }
  return directory
}
