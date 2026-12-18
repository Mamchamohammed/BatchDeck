import { readFileSync } from 'node:fs'

export type ScriptCodePage = 65001 | 1252

const utf8 = new TextDecoder('utf-8', { fatal: true })
const legacy = new TextDecoder('windows-1252')
const legacyBytes = new Map(
  Array.from({ length: 256 }, (_, byte) => [legacy.decode(Uint8Array.of(byte)), byte])
)

export function readContents(bytes: Buffer): string {
  try {
    return utf8.decode(bytes)
  } catch {
    return legacy.decode(bytes)
  }
}

export function scriptCodePage(file: string): ScriptCodePage {
  const bytes = readFileSync(file)
  try {
    utf8.decode(bytes)
    return 65001
  } catch {
    return 1252
  }
}

export function encodeForCodePage(text: string, codePage: ScriptCodePage): Buffer {
  if (codePage === 65001) return Buffer.from(text, 'utf8')
  return Buffer.from(
    Array.from(text, (character) => {
      const byte = legacyBytes.get(character)
      if (byte === undefined) {
        throw new Error('This Windows-1252 script cannot use one or more of these characters.')
      }
      return byte
    })
  )
}

export function encodeContents(contents: string, original?: Buffer): Buffer {
  const normalized = contents.replace(/\r\n|\r|\n/g, '\r\n')
  if (original) {
    try {
      utf8.decode(original)
    } catch {
      return encodeForCodePage(normalized, 1252)
    }
    if (original.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) {
      return Buffer.from(`\ufeff${normalized}`, 'utf8')
    }
  }
  return Buffer.from(normalized, 'utf8')
}
