import { compileResult, type CvCompiler } from './compiler.ts'

/** This machine's pdflatex, through the route scripts/cvCompileDev.ts adds to `vite dev`. */
export const localPdflatex: CvCompiler = {
  label: 'pdflatex on this machine (vite dev)',
  async compile(tex, signal) {
    const response = await fetch('/__cv/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-CV-Compile': '1' },
      body: tex,
      signal,
    })
    const body = await response.json().catch(() => ({})) as { log?: string; pdf?: string | null; passes?: number; ms?: number; error?: string }
    if (!response.ok) throw new Error(body.error ?? `The compile failed (${response.status}).`)
    const pdf = body.pdf ? Uint8Array.from(atob(body.pdf), char => char.charCodeAt(0)) : null
    return compileResult(body.log ?? '', pdf, body.passes ?? 1, body.ms ?? 0)
  },
}
