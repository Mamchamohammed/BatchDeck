import { useEffect, useState } from 'react'
import type { ScriptOutput } from '../../../shared/batch'

export function useScriptOutput(
  name: string | undefined,
  runId: string | undefined,
  onError: (error: unknown) => void
): ScriptOutput | null {
  const [output, setOutput] = useState<ScriptOutput | null>(null)
  useEffect(() => {
    if (!name || !runId) return
    let active = true
    const receive = (next: ScriptOutput): void => {
      if (!active || next.runId !== runId) return
      setOutput((previous) =>
        (previous?.chunks.at(-1)?.sequence ?? 0) > (next.chunks.at(-1)?.sequence ?? 0)
          ? previous
          : next
      )
    }
    const unsubscribe = window.batch.onOutput(receive)
    void window.batch
      .output(name)
      .then((initial) => {
        if (initial) receive(initial)
      })
      .catch((error: unknown) => {
        if (active) onError(error)
      })
    return () => {
      active = false
      unsubscribe()
    }
  }, [name, onError, runId])

  return output
}
