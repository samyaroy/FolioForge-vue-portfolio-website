import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { ENGINE_BASE } from '../../src/cv/compile/enginePath.ts'
import { createAdminWorker } from '../index.ts'

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url))
const FOLDER = path.join(PUBLIC, ENGINE_BASE)
const PAGE_POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: blob: data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"

const { publicKey, privateKey } = await generateKeyPair('RS256')
const worker = createAdminWorker(createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'test-key', alg: 'RS256' }] }))
const origin = 'https://admin.samyabrata.codeium.xyz'
const issuer = 'https://test-team.cloudflareaccess.com'
console.warn = () => {}

/** The asset binding as deployed: the built files, and index.html for anything missing. */
const ASSETS = {
  async fetch(request) {
    const file = path.join(PUBLIC, decodeURIComponent(new URL(request.url).pathname))
    const bytes = await readFile(file).catch(() => null)
    return bytes ? new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } }) : new Response('<!doctype html>', { headers: { 'content-type': 'text/html; charset=utf-8' } })
  },
}
const env = { ADMIN_ORIGIN: origin, ACCESS_ISSUER: issuer, ACCESS_AUDIENCE: 'a'.repeat(64), ACCESS_OWNER_EMAIL: 'owner@example.com', CSRF_SECRET: 'test-only-secret-with-at-least-32-characters', ASSETS }
const now = Math.floor(Date.now() / 1000)
const token = await new SignJWT({ sub: 'owner-subject', email: env.ACCESS_OWNER_EMAIL, iss: issuer, aud: env.ACCESS_AUDIENCE, iat: now, exp: now + 3600 }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(privateKey)
const get = (pathname, headers = { 'Cf-Access-Jwt-Assertion': token }) => worker.fetch(new Request(`${origin}${pathname}`, { headers }), env)

async function vendored() {
  const entries = await readdir(FOLDER, { recursive: true, withFileTypes: true })
  return entries.filter(entry => entry.isFile()).map(entry => path.relative(FOLDER, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
}

test('the engine is behind Access like every other file', async () => {
  assert.equal((await get(`${ENGINE_BASE}engine.js`, {})).status, 401)
})

test('WebAssembly is allowed for the engine only, and the page policy is unchanged', async () => {
  const engine = (await get(`${ENGINE_BASE}engine.js`)).headers.get('content-security-policy')
  assert.equal(engine, `default-src 'none'; script-src ${origin}/cv-engine/ 'wasm-unsafe-eval'; connect-src ${origin}/cv-engine/; base-uri 'none'; frame-ancestors 'none'`)
  for (const page of ['/', '/cv/builder/academic', '/api/session', '/cv-engine', '/cv-engineering/x.js']) {
    const response = await get(page)
    assert.equal(response.headers.get('content-security-policy'), PAGE_POLICY, page)
    assert.equal(response.headers.get('cache-control'), 'no-store', page)
  }
})

test('a TeX file is cached and carries the name the engine stores it under', async () => {
  const article = await get(`${ENGINE_BASE}tex/pdftex/26/article.cls`)
  assert.equal(article.status, 200)
  assert.equal(article.headers.get('fileid'), 'article.cls')
  assert.match(article.headers.get('cache-control'), /^private, .*immutable/)
  assert.equal((await get(`${ENGINE_BASE}tex/pdftex/3/cmr10`)).headers.get('fileid'), 'cmr10.tfm')
})

test('the format is served as gzip under the name the engine asks for', async () => {
  const response = await get(`${ENGINE_BASE}tex/pdftex/10/swiftlatexpdftex.fmt`)
  assert.equal(response.headers.get('content-encoding'), 'gzip')
  assert.equal(response.headers.get('fileid'), 'swiftlatexpdftex.fmt')
  assert.ok(gunzipSync(Buffer.from(await response.arrayBuffer())).length > 10_000_000)
})

test('a missing file is never the admin page', async () => {
  const tex = await get(`${ENGINE_BASE}tex/pdftex/26/hyperref.cfg`)
  assert.equal(tex.status, 301)
  assert.equal(tex.headers.has('location'), false)
  assert.equal(await tex.text(), '')
  for (const name of ['nope.js', '../../index.html', 'tex/pdftex/26/a%2Fb']) {
    const response = await get(`${ENGINE_BASE}${name}`)
    assert.equal(response.status, 404, name)
    assert.equal(await response.text(), '', name)
  }
})

test('every vendored file matches the manifest, and nothing else is there', async () => {
  const manifest = new Map((await readFile(path.join(FOLDER, 'MANIFEST.sha256'), 'utf8')).trim().split('\n').map(line => [line.slice(66), line.slice(0, 64)]))
  const files = (await vendored()).filter(name => name !== 'MANIFEST.sha256')
  assert.deepEqual(files.toSorted(), [...manifest.keys()].toSorted())
  for (const name of files) {
    assert.equal(createHash('sha256').update(await readFile(path.join(FOLDER, name))).digest('hex'), manifest.get(name), name)
    assert.doesNotMatch(name, /\.html?$/i)
    assert.ok((await stat(path.join(FOLDER, name))).size < 25 * 1024 * 1024, `${name} is over Cloudflare's asset limit`)
  }
  for (const licence of ['LICENSE.txt', 'licenses/GPL-2.0.txt', 'licenses/LPPL-1.3c.txt', 'licenses/OFL-amsfonts.txt', 'licenses/OFL-marvosym.txt', 'licenses/ec-copyrite.txt', 'licenses/cm-super-README.txt']) {
    assert.ok(manifest.has(licence), licence)
  }
})
