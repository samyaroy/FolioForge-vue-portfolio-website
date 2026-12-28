import { parseLog, type CompileLog } from './parseLog.ts'

/**
 * What one compile produced. The builder never sees which TeX ran it: the
 * vendored browser engine (browserEngine.ts), or this machine's pdflatex behind
 * `vite dev` (localPdflatex.ts).
 */
export type CompileResult = {
  /** `errors`: pdfTeX recovered and wrote a PDF anyway, so it is shown but the build has failed. */
  outcome: 'ok' | 'errors' | 'failed'
  pdf: Uint8Array<ArrayBuffer> | null
  log: string
  parsed: CompileLog
  passes: number
  ms: number
}

export type CvCompiler = {
  /** Names the TeX in the build console, so a preview is never mistaken for the deployed engine's. */
  label: string
  /** Licence and source of an engine this site hands to the browser. */
  source?: { license: string; licenseUrl: string; url: string }
  /** Why the first compile takes longer, where it does. */
  slowStart?: string
  compile: (tex: string, signal: AbortSignal) => Promise<CompileResult>
}

export function compileResult(log: string, pdf: Uint8Array<ArrayBuffer> | null, passes: number, ms: number): CompileResult {
  const parsed = parseLog(log)
  // A worker can return an earlier PDF when TeX wrote no output.
  if (parsed.pages === 0 || !pdf?.byteLength) pdf = null
  const outcome = !pdf ? 'failed' : parsed.errors.length ? 'errors' : 'ok'
  return { outcome, pdf, log, parsed, passes, ms }
}

export function downloadablePdf(
  { result, running, outdated, error }: {
    result: CompileResult | null
    running: boolean
    outdated: boolean
    error: string | null
  },
  canCompile: boolean,
) {
  if (!canCompile || running || outdated || error || result?.outcome !== 'ok') return null
  return result.pdf
}
