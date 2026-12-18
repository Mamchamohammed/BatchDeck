import type { OutputChunk, ScriptOutput } from '../../shared/batch'
import type { ScriptCodePage } from './script-encoding'
import type { BatchChild } from './windows-process'

const maxOutput = 128 * 1024
const maxChunks = 1200
const flushIntervalMs = 75

export class ExecutionOutput {
  private readonly chunks: OutputChunk[] = []
  private nextSequence = 0
  private length = 0
  private discarded = false
  private timer?: NodeJS.Timeout

  constructor(
    private readonly runId: string,
    private readonly changed: (output: ScriptOutput) => void
  ) {}

  capture(child: BatchChild, codePage: ScriptCodePage): void {
    for (const stream of ['stdout', 'stderr'] as const) {
      const decoder = new TextDecoder(codePage === 1252 ? 'windows-1252' : 'utf-8')
      child[stream].on('data', (data: Buffer) => {
        const text = decoder.decode(data, { stream: true })
        if (text) this.append(stream, text)
      })
      child[stream].on('end', () => {
        const tail = decoder.decode()
        if (tail) this.append(stream, tail)
      })
      child[stream].on('error', (failure: Error) => {
        this.append('stderr', `${failure.message}\n`)
      })
    }
  }

  append(stream: OutputChunk['stream'], text: string): void {
    const retained = text.slice(-maxOutput)
    this.chunks.push({ sequence: ++this.nextSequence, stream, text: retained })
    this.length += retained.length
    if (text.length > maxOutput) this.discarded = true
    while (this.length > maxOutput || this.chunks.length > maxChunks) {
      this.length -= this.chunks.shift()!.text.length
      this.discarded = true
    }
    this.timer ??= setTimeout(() => this.flush(), flushIntervalMs)
  }

  flush(): void {
    this.dispose()
    if (this.chunks.length) this.changed(this.snapshot())
  }

  snapshot(): ScriptOutput {
    return { runId: this.runId, chunks: this.chunks, discarded: this.discarded }
  }

  dispose(): void {
    clearTimeout(this.timer)
    this.timer = undefined
  }
}
