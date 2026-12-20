import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { channels, type BatchApi } from '../shared/batch'

function subscribe<T>(channel: string, callback: (data: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, data: T): void => callback(data)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: BatchApi = {
  list: () => ipcRenderer.invoke(channels.list),
  refresh: () => ipcRenderer.invoke(channels.refresh),
  read: (name) => ipcRenderer.invoke(channels.read, name),
  save: (draft, editing) => ipcRenderer.invoke(channels.save, draft, editing),
  rename: (name, newName) => ipcRenderer.invoke(channels.rename, name, newName),
  delete: (name) => ipcRenderer.invoke(channels.delete, name),
  run: (name) => ipcRenderer.invoke(channels.run, name),
  stop: (name) => ipcRenderer.invoke(channels.stop, name),
  restart: (name) => ipcRenderer.invoke(channels.restart, name),
  sendInput: (name, runId, value, mode) =>
    ipcRenderer.invoke(channels.sendInput, name, runId, value, mode),
  output: (name) => ipcRenderer.invoke(channels.output, name),
  preferences: (preferences) => ipcRenderer.invoke(channels.preferences, preferences),
  openFolder: () => ipcRenderer.invoke(channels.openFolder),
  changeFolder: (action) => ipcRenderer.invoke(channels.changeFolder, action),
  onChanged: (callback) => subscribe(channels.changed, callback),
  onOutput: (callback) => subscribe(channels.outputChanged, callback)
}

contextBridge.exposeInMainWorld('batch', api)
