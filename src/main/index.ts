import { app, BrowserWindow, dialog, nativeTheme } from 'electron'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import windowsIcon from '../../build/batchdeck.ico?asset'
import { registerBatchIpc } from './batch/ipc'
import { ScriptLibrary } from './batch/script-library'
import { findLegacyProfile } from './batch/storage'
import { readSetupDirectory } from './batch/scripts-directory'

const rendererFile = join(__dirname, '../renderer/index.html')
const devUrl = is.dev ? process.env.ELECTRON_RENDERER_URL : undefined
const rendererUrl = devUrl ? new URL(devUrl).href : pathToFileURL(rendererFile).href
let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  const window = new BrowserWindow({
    title: 'BatchDeck',
    ...(process.platform === 'win32' ? { icon: windowsIcon } : {}),
    width: 1280,
    height: 880,
    minWidth: 480,
    minHeight: 580,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#10121a' : '#f5f7fb',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  mainWindow = window
  window.once('ready-to-show', () => window.show())
  window.once('closed', () => {
    mainWindow = null
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  if (devUrl) void window.loadURL(rendererUrl)
  else void window.loadFile(rendererFile)
}

// Keep the existing settings profile on upgrade.
if (!app.commandLine.hasSwitch('user-data-dir')) {
  const legacy = findLegacyProfile(app.getPath('appData'), app.getPath('userData'))
  if (legacy) app.setPath('userData', legacy)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow?.isMinimized()) mainWindow.restore()
    mainWindow?.focus()
  })
  app
    .whenReady()
    .then(() => {
      electronApp.setAppUserModelId('com.electron.app')
      app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

      const userData = app.getPath('userData')
      const installedRoot = process.platform === 'win32' ? dirname(process.execPath) : userData
      const directory = join(app.isPackaged ? installedRoot : app.getAppPath(), 'scripts')
      const installed = app.isPackaged && process.platform === 'win32'
      const library = new ScriptLibrary(
        directory,
        userData,
        installed ? readSetupDirectory(installedRoot) : undefined
      )
      nativeTheme.themeSource = library.state.preferences.theme
      const runner = registerBatchIpc(library, () => mainWindow, rendererUrl)
      let quitting = false
      let cleanedUp = false
      app.on('before-quit', (event) => {
        if (cleanedUp) return
        event.preventDefault()
        if (quitting) return
        quitting = true
        void runner.shutdown().finally(() => {
          cleanedUp = true
          app.quit()
        })
      })
      createWindow()
      app.on('activate', () => {
        if (!mainWindow && !quitting) createWindow()
      })
      app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') app.quit()
      })
    })
    .catch((error: Error) => {
      dialog.showErrorBox('BatchDeck could not start', error.message)
      app.quit()
    })
}
