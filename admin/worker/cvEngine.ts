import { ENGINE_ROOT } from '../src/cv/compile/enginePath.ts'
import type { WorkerEnv } from './types.ts'

/**
 * Serves the vendored TeX engine (docs/cv_architecture.md §8). Its responses
 * carry their own policy, the only one that allows WebAssembly: a dedicated
 * worker is governed by the policy sent with its script, so the engine runs
 * while every admin page stays as locked down as before. The engine can fetch
 * nothing outside its own folder, so it cannot reach the API.
 */
const FORMAT = /\/tex\/pdftex\/10\/[\w.-]+\.fmt$/
const TEX_FILE = /\/tex\/pdftex\/(\d+)\/([\w.+-]+)$/

export function isEnginePath(pathname: string) {
  return pathname.startsWith(ENGINE_ROOT)
}

export function enginePolicy(origin: string) {
  const files = `${origin}${ENGINE_ROOT}`
  return `default-src 'none'; script-src ${files} 'wasm-unsafe-eval'; connect-src ${files}; base-uri 'none'; frame-ancestors 'none'`
}

export async function engineResponse(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url)
  const tex = TEX_FILE.exec(url.pathname)
  const isFormat = FORMAT.test(url.pathname)
  // The format is stored compressed: 6 MB instead of 22.
  if (isFormat) url.pathname += '.gz'

  const asset = await env.ASSETS.fetch(new Request(url, { method: request.method, headers: conditional(request) }))
  if (asset.status === 304) return cached(asset)
  // A missing file falls back to the admin's index.html, which TeX would read
  // as a package. The folder holds no HTML, so HTML here always means missing.
  if (!asset.ok || asset.headers.get('content-type')?.startsWith('text/html')) return missing(Boolean(tex))

  const response = cached(asset)
  if (!tex) return response
  // The engine names its copy of each file after this header; without it every
  // file would land on the same name.
  response.headers.set('fileid', tex[1] === '3' ? `${tex[2]}.tfm` : tex[2])
  response.headers.set('content-type', 'application/octet-stream')
  if (!isFormat) return response
  response.headers.set('content-encoding', 'gzip')
  response.headers.delete('content-length')
  return new Response(response.body, { status: response.status, headers: response.headers, encodeBody: 'manual' })
}

function conditional(request: Request) {
  const tag = request.headers.get('if-none-match')
  return tag ? { 'if-none-match': tag } : undefined
}

function cached(asset: Response) {
  const response = new Response(asset.body, asset)
  response.headers.set('cache-control', 'private, max-age=31536000, immutable')
  return response
}

/**
 * TeX probes for optional files, such as a .cfg beside a package. The engine
 * remembers a file as absent only when told so with a 301, and asks for it
 * again on every pass after a 404. There is no Location, so nothing follows it.
 */
function missing(isTexFile: boolean) {
  return new Response(null, {
    status: isTexFile ? 301 : 404,
    headers: { 'cache-control': isTexFile ? 'private, max-age=86400' : 'no-store', 'content-type': 'text/plain' },
  })
}
