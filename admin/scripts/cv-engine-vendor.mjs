#!/usr/bin/env node
/**
 * Rebuilds admin/public/cv-engine/, the TeX engine the CV builder compiles with
 * in the browser (docs/cv_architecture.md §8). Needed only when a template asks
 * for a package the folder does not have, or to move to a newer TeX Live:
 *
 *   npm run cv:engine -- <folder>    the unzipped SwiftLaTeX release (20-02-2022.zip)
 *
 * It serves the engine and this machine's TeX Live on 127.0.0.1 and prints an
 * address. Opened in a browser, that page has the engine build its own LaTeX
 * format and compile every preset. Each file the engine asked for is then
 * copied, with the Computer Modern fonts new wording might need, and listed in
 * MANIFEST.sha256. Change VERSION whenever the files change: they are served
 * as immutable.
 *
 * The engine itself is copied unmodified. It is AGPL-3.0, so keep it that way.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { ENGINE_BASE } from '../src/cv/compile/enginePath.ts'
import { renderTex } from '../src/cv/render.ts'
import { resolvePreset } from '../src/cv/resolve.ts'
import { REPO_ROOT, loadCvContent } from './cvContent.mjs'

const release = process.argv[2]
if (!release || !fs.existsSync(path.join(release, 'swiftlatexpdftex.wasm'))) {
  console.error('Give the folder the SwiftLaTeX release was unzipped to (it holds swiftlatexpdftex.wasm).')
  process.exit(1)
}

const OUT = path.join(REPO_ROOT, 'admin/public', ENGINE_BASE)
const PORT = 5311
const ORIGIN = `http://127.0.0.1:${PORT}`
// kpathsea's numbers for the kinds of file pdfTeX asks for.
const KINDS = { 3: 'tfm', 11: 'map', 26: 'tex', 32: 'type1 fonts', 33: 'vf', 44: 'enc files' }
const FORMAT = '10/swiftlatexpdftex.fmt'
// English hyphenation only. With every language the format passes Cloudflare's
// 25 MiB limit for one asset.
const LANGUAGES = 'english hyphen.tex\n=usenglish\n=USenglish\n=american\ndumylang dumyhyph.tex\nnohyphenation zerohyph.tex\n'
const COMPANION = ['tcrm', 'tcbx', 'tcti'].flatMap(family => ['0600', '0700', '0800', '0900', '1000', '1095', '1200'].map(size => family + size))

const which = (...args) => {
  try { return execFileSync('kpsewhich', ['-progname=pdflatex', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null } catch { return null }
}
const texRoot = path.dirname(which('-var-value=TEXMFROOT') + '/x')
const found = new Map()
let recorded = new Map()

function texFile(kind, name) {
  const key = `${kind}/${name}`
  if (!found.has(key)) {
    let bytes = null
    if (key === '26/language.dat') bytes = Buffer.from(LANGUAGES)
    else if (KINDS[kind] && /^[\w.+][\w.+-]*$/.test(name)) {
      const file = which(`-format=${KINDS[kind]}`, name)
      if (file && fs.realpathSync(file).startsWith(texRoot)) bytes = fs.readFileSync(file)
    }
    found.set(key, bytes)
  }
  const bytes = found.get(key)
  if (bytes) recorded.set(key, bytes)
  return bytes
}

const content = await loadCvContent()
if (content.issues.length) throw new Error('The CV content has problems; run npm run cv:build first.')
const sources = content.presets.map(preset => ({ id: preset.id, tex: renderTex(resolvePreset(preset, content.context)) }))

const PAGE = `
const out = document.querySelector('pre'), say = text => { out.textContent += text + '\\n' }
const start = () => new Promise((resolve, reject) => {
  const worker = new Worker('/engine.js')
  worker.onerror = reject
  worker.onmessage = ({ data }) => data.result === 'ok' ? (worker.postMessage({ cmd: 'settexliveurl', url: location.origin + '/tex/' }), resolve(worker)) : reject(Error('The engine did not start.'))
})
const run = (worker, cmd) => new Promise(resolve => { worker.onmessage = ({ data }) => { if (data.cmd === 'compile') resolve(data) }; worker.postMessage({ cmd }) })
try {
  say('Building the format; this takes about a minute.')
  const builder = await start(), format = await run(builder, 'compileformat')
  if (format.result !== 'ok') throw Error(format.log.slice(-2000))
  await fetch('/format', { method: 'POST', body: format.pdf })
  builder.terminate()
  const worker = await start()
  for (const { id, tex } of await (await fetch('/sources')).json()) {
    worker.postMessage({ cmd: 'writefile', url: 'main.tex', src: tex })
    const result = await run(worker, 'compilelatex')
    if (result.result !== 'ok') throw Error(id + '\\n' + result.log.slice(-2000))
    say(id + ' compiled')
  }
  say(await (await fetch('/finish', { method: 'POST' })).text())
} catch (error) { say('STOPPED: ' + error.message) }
window.finished = true
`

function finish() {
  const cm = path.dirname(which('cmr10.pfb'))
  for (const file of fs.readdirSync(cm).filter(name => name.endsWith('.pfb'))) {
    texFile(32, file)
    texFile(3, file.slice(0, -4))
  }
  const map = found.get('11/pdftex.map').toString('latin1').split('\n')
  for (const font of COMPANION) {
    texFile(3, font)
    const pfb = /<(\S+\.pfb)/.exec(map.find(line => line.startsWith(`${font} `)) ?? '')?.[1]
    if (pfb) texFile(32, pfb)
  }
  // The full map names every font in TeX Live; keep the lines for these.
  const lines = map.filter(line => {
    const pfb = /<(\S+\.pfb)/.exec(line)?.[1]
    return pfb && recorded.has(`32/${pfb}`) && recorded.has(`3/${line.split(' ')[0]}`)
  })
  recorded.set('11/pdftex.map', Buffer.from(`${lines.join('\n')}\n`, 'latin1'))

  for (const entry of ['tex', 'engine.js', 'swiftlatexpdftex.wasm']) fs.rmSync(path.join(OUT, entry), { recursive: true, force: true })
  const write = (name, bytes) => {
    fs.mkdirSync(path.dirname(path.join(OUT, name)), { recursive: true })
    fs.writeFileSync(path.join(OUT, name), bytes)
  }
  write('engine.js', fs.readFileSync(path.join(release, 'swiftlatexpdftex.js')))
  write('swiftlatexpdftex.wasm', fs.readFileSync(path.join(release, 'swiftlatexpdftex.wasm')))
  for (const [key, bytes] of recorded) {
    // Stored compressed; the Worker sends it with Content-Encoding: gzip.
    if (key === FORMAT) write(`tex/pdftex/${key}.gz`, gzipSync(bytes, { level: 9 }))
    else write(`tex/pdftex/${key}`, bytes)
  }
  const files = fs.readdirSync(OUT, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(OUT, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter(name => name !== 'MANIFEST.sha256')
    .sort()
  write('MANIFEST.sha256', files.map(name => `${createHash('sha256').update(fs.readFileSync(path.join(OUT, name))).digest('hex')}  ${name}\n`).join(''))
  return `${files.length} files written to ${path.relative(REPO_ROOT, OUT)}`
}

const server = http.createServer(async (request, response) => {
  const send = (status, type, body, headers = {}) => { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...headers }); response.end(body) }
  if (request.headers.host !== `127.0.0.1:${PORT}`) return send(403, 'text/plain', '')
  const { pathname } = new URL(request.url, ORIGIN)
  if (request.method === 'POST') {
    if (request.headers.origin !== ORIGIN) return send(403, 'text/plain', '')
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    if (pathname === '/format') {
      // What building the format read is inside it now.
      found.clear()
      recorded = new Map()
      found.set(FORMAT, Buffer.concat(chunks))
      return send(200, 'text/plain', '')
    }
    if (pathname === '/finish') {
      const summary = finish()
      console.log(summary)
      send(200, 'text/plain', summary)
      server.close()
      server.closeAllConnections?.()
      return
    }
  }
  if (pathname === '/') return send(200, 'text/html', '<!doctype html><title>CV engine</title><pre></pre><script type="module" src="/page.js"></script>')
  if (pathname === '/page.js') return send(200, 'text/javascript', PAGE)
  if (pathname === '/sources') return send(200, 'application/json', JSON.stringify(sources))
  if (pathname === '/engine.js') return send(200, 'text/javascript', fs.readFileSync(path.join(release, 'swiftlatexpdftex.js')))
  if (pathname === '/swiftlatexpdftex.wasm') return send(200, 'application/wasm', fs.readFileSync(path.join(release, 'swiftlatexpdftex.wasm')))
  const match = /^\/tex\/pdftex\/(\d+)\/([^/]+)$/.exec(pathname)
  const bytes = match && texFile(match[1], decodeURIComponent(match[2]))
  if (bytes) return send(200, 'application/octet-stream', bytes, { fileid: match[1] === '3' ? `${match[2]}.tfm` : match[2] })
  return send(match ? 301 : 404, 'text/plain', '')
})
server.listen(PORT, '127.0.0.1', () => console.log(`Open ${ORIGIN}/ in a browser and leave it until it says the files are written.`))
