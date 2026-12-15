// Run by `npm run build`, after Vite has written site/. It writes site/build.json, which says
// what the page was built from and what the build holds. The lab's own tests read it
// (tests/test_client_build.py), so that a committed build which is older than the source, or
// only partly committed, is caught without Node.
//
// A digest, which that test computes again in Python: for each file, the line
// "<path>\0<SHA-256 of its bytes>\n", the path relative to the folder with forward slashes, the
// lines in the order of the paths' UTF-8 bytes; then the SHA-256 of those lines together.

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const client = fileURLToPath(new URL('..', import.meta.url))
const site = join(client, 'site')
const stampFile = join(site, 'build.json')

// What the page is built from, relative to client/. tests/test_client_build.py has the same list.
const BUILT_FROM = ['src', 'public', 'index.html', 'package-lock.json', 'vite.config.ts']

/** Every plain file at `path`, or under it when it is a folder. A link is not followed. */
function filesUnder(path) {
  if (!existsSync(path)) return []
  if (!statSync(path).isDirectory()) return [path]
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const inside = join(path, entry.name)
    if (entry.isDirectory()) return filesUnder(inside)
    return entry.isFile() ? [inside] : []
  })
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function digest(root, files) {
  const lines = files
    .map((file) => relative(root, file).split(sep).join('/'))
    .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
    .map((path) => `${path}\0${sha256(readFileSync(join(root, path)))}\n`)
  return sha256(lines.join(''))
}

if (!existsSync(join(site, 'index.html'))) {
  console.error('stamp-build: site/index.html is not there. Run this after `vite build`.')
  process.exit(1)
}

const stamp = {
  source: digest(client, BUILT_FROM.flatMap((name) => filesUnder(join(client, name)))),
  site: digest(site, filesUnder(site).filter((file) => file !== stampFile)),
}
writeFileSync(stampFile, JSON.stringify(stamp, null, 2) + '\n')
console.log(`site/build.json: built from ${stamp.source.slice(0, 12)}, holds ${stamp.site.slice(0, 12)}`)
