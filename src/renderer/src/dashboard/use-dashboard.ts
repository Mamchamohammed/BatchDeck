import { useCallback, useEffect, useState } from 'react'
import type { Dashboard, Preferences, Script, ScriptDraft } from '../../../shared/batch'
import { emptyFilters, type Filters } from '../script-library/filters'
import type { ScriptCommand } from '../script-library/script-table'
import { errorText } from '../error-text'
import type { Section } from './sidebar'

type Dialog =
  | { type: 'editor'; draft: ScriptDraft; editing: boolean }
  | { type: 'rename' | 'delete'; name: string }

const defaultDraft: ScriptDraft = {
  name: '',
  contents: '@echo off\n',
  category: '',
  cwd: '',
  args: []
}

interface DashboardView {
  dashboard: Dashboard | null
  section: Section
  selected: Script | undefined
  filters: Filters
  dialog: Dialog | null
  error: string
  refreshing: boolean
  savingPrefs: boolean
  pending: ReadonlySet<string>
  categories: string[]
  categoryFilters: string[]
  running: number
  reportError(failure: unknown): void
  navigate(section: Section): void
  openFolder(): void
  refresh(): Promise<void>
  command(action: ScriptCommand, name: string): Promise<void>
  updatePreferences(preferences: Preferences): Promise<void>
  setSelection(name: string): void
  setFilters(filters: Filters): void
  dismissError(): void
  createScript(): void
  closeDialog(): void
  saveScript(draft: ScriptDraft, editing: boolean): Promise<void>
  confirmScriptAction(action: 'rename' | 'delete', name: string, newName: string): Promise<void>
}

export function useDashboard(): DashboardView {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [section, setSection] = useState<Section>('Overview')
  const [selection, setSelection] = useState('')
  const [filters, setFilters] = useState(emptyFilters)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [pending, setPending] = useState<Set<string>>(new Set())
  const reportError = useCallback((failure: unknown) => setError(errorText(failure)), [])

  useEffect(() => {
    let active = true
    const receive = (value: Dashboard): void => {
      if (active)
        setDashboard((current) =>
          !current || value.revision >= current.revision ? value : current
        )
    }
    const unsubscribe = window.batch.onChanged(receive)
    void window.batch
      .list()
      .then(receive)
      .catch((failure: unknown) => {
        if (active) reportError(failure)
      })
    return () => {
      active = false
      unsubscribe()
    }
  }, [reportError])

  const scripts = dashboard?.scripts ?? []
  const selected =
    scripts.find((script) => script.name.toLowerCase() === selection.toLowerCase()) ?? scripts[0]
  const categories = [...new Set(scripts.map((script) => script.category).filter(Boolean))].sort(
    (left, right) => left.localeCompare(right)
  )
  const categoryFilters =
    scripts.some((script) => !script.category) && !categories.includes('Uncategorized')
      ? [...categories, 'Uncategorized']
      : categories
  const running = scripts.filter((script) => script.execution?.status === 'Running').length

  function navigate(next: Section): void {
    setSection(next)
    if (next !== 'Settings') setFilters(emptyFilters)
  }

  function openFolder(): void {
    setError('')
    void window.batch.openFolder().catch(reportError)
  }

  async function refresh(): Promise<void> {
    setRefreshing(true)
    setError('')
    try {
      await window.batch.refresh()
    } catch (failure) {
      reportError(failure)
    } finally {
      setRefreshing(false)
    }
  }

  async function command(action: ScriptCommand, name: string): Promise<void> {
    if (action === 'rename' || action === 'delete') {
      setDialog({ type: action, name })
      return
    }
    const key = name.toLowerCase()
    setError('')
    setPending((current) => new Set(current).add(key))
    setSelection(name)
    try {
      if (action === 'edit') {
        const draft = await window.batch.read(name)
        setDialog({ type: 'editor', draft, editing: true })
      } else {
        await window.batch[action](name)
      }
    } catch (failure) {
      reportError(failure)
    } finally {
      setPending((current) => {
        const next = new Set(current)
        next.delete(key)
        return next
      })
    }
  }

  async function updatePreferences(preferences: Preferences): Promise<void> {
    setSavingPrefs(true)
    setError('')
    try {
      await window.batch.preferences(preferences)
    } catch (failure) {
      reportError(failure)
    } finally {
      setSavingPrefs(false)
    }
  }

  function createScript(): void {
    setDialog({ type: 'editor', draft: defaultDraft, editing: false })
  }

  function closeDialog(): void {
    setDialog(null)
  }

  async function saveScript(draft: ScriptDraft, editing: boolean): Promise<void> {
    await window.batch.save(draft, editing)
    setSelection(draft.name)
    setFilters(emptyFilters)
    closeDialog()
  }

  async function confirmScriptAction(
    action: 'rename' | 'delete',
    name: string,
    newName: string
  ): Promise<void> {
    if (action === 'rename') {
      await window.batch.rename(name, newName)
      if (selected?.name === name) setSelection(newName)
    } else {
      await window.batch.delete(name)
    }
    closeDialog()
  }

  return {
    dashboard,
    section,
    selected,
    filters,
    dialog,
    error,
    refreshing,
    savingPrefs,
    pending,
    categories,
    categoryFilters,
    running,
    reportError,
    navigate,
    openFolder,
    refresh,
    command,
    updatePreferences,
    setSelection,
    setFilters,
    dismissError: () => setError(''),
    createScript,
    closeDialog,
    saveScript,
    confirmScriptAction
  }
}
