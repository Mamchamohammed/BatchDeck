import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const tag = process.env.GITHUB_REF_NAME

if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag) || tag !== `v${version}`) {
  throw new Error(`Expected a stable release tag matching package.json (v${version}), got ${tag}`)
}
if (lock.version !== version || lock.packages[''].version !== version) {
  throw new Error('Update package-lock.json to match package.json before releasing')
}

const sections = readFileSync('CHANGELOG.md', 'utf8').replaceAll('\r\n', '\n').split(/^## /m)
const entries = sections.slice(1).filter((section) => section.startsWith(`[${version}]\n`))
const notes = entries[0]?.split('\n').slice(1).join('\n').trim()
if (entries.length !== 1 || !notes) {
  throw new Error(`Expected one nonempty "## [${version}]" section in CHANGELOG.md`)
}

mkdirSync('release')
writeFileSync('release/notes.md', notes + '\n')
