import { compileResult, type CvCompiler } from './compiler.ts'
import { ENGINE_BASE } from './enginePath.ts'

/**
 * pdfTeX in the browser: the vendored SwiftLaTeX engine, unmodified, in a worker
 * of its own under its own policy (cv_architecture.md §8). It is a separate
 * program under AGPL-3.0, reached only through the messages below.
 *
 * One engine is kept for the session. It holds the format and every TeX file it
 * has read, so only the first compile waits for the download, and the .aux of
 * the last compile usually saves hyperref its second pass.
 */
const COMPILE_TIMEOUT_MS = 30_000
// The first compile also downloads about 8 MB, on whatever connection there is.
const FIRST_COMPILE_TIMEOUT_MS = 300_000
const MAX_PASSES = 3
const MAIN = 'main.tex'

type EngineMessage = { result: 'ok' | 'failed'; cmd?: string; log?: string; pdf?: ArrayBuffer }
type Reply = { log: string; pdf: Uint8Array<ArrayBuffer> | null }

let engine: Promise<Worker> | null = null
/** Whether this engine has compiled once, and so has its files. */
let warm = false
let queue: Promise<unknown> = Promise.resolve()

function stopEngine() {
  void engine?.then(worker => worker.terminate(), () => undefined)
  engine = null
  warm = false
}

/** The next message `accept` takes, or a rejection if the worker fails or goes quiet. */
function reply(worker: Worker, accept: (message: EngineMessage) => boolean, timeoutMs: number) {
  return new Promise<EngineMessage>((resolve, reject) => {
    const done = (settle: () => void) => {
      clearTimeout(timer)
      worker.onmessage = null
      worker.onerror = null
      settle()
    }
    const timer = setTimeout(() => done(() => reject(new Error(`The compile ran past ${timeoutMs / 1000} s and was stopped.`))), timeoutMs)
    worker.onmessage = ({ data }: MessageEvent<EngineMessage>) => { if (accept(data)) done(() => resolve(data)) }
    worker.onerror = () => done(() => reject(new Error('The TeX engine could not run in this browser. The .tex can still be downloaded.')))
  })
}

function startEngine(): Promise<Worker> {
  engine ??= (async () => {
    const worker = new Worker(`${ENGINE_BASE}engine.js`)
    try {
      const started = await reply(worker, message => message.cmd === undefined || message.result === 'failed', FIRST_COMPILE_TIMEOUT_MS)
      if (started.result !== 'ok') throw new Error('The TeX engine did not start. The .tex can still be downloaded.')
    } catch (error) {
      worker.terminate()
      throw error
    }
    // Before anything is compiled: the engine's own default is a server of its authors'.
    worker.postMessage({ cmd: 'settexliveurl', url: `${location.origin}${ENGINE_BASE}tex/` })
    worker.postMessage({ cmd: 'setmainfile', url: MAIN })
    return worker
  })()
  return engine
}

async function pass(worker: Worker): Promise<Reply> {
  const compiled = reply(worker, message => message.cmd === 'compile', warm ? COMPILE_TIMEOUT_MS : FIRST_COMPILE_TIMEOUT_MS)
  worker.postMessage({ cmd: 'compilelatex' })
  const { log = '', pdf } = await compiled
  return { log, pdf: pdf ? new Uint8Array(pdf) : null }
}

async function compile(tex: string, signal: AbortSignal) {
  // Superseded while it waited its turn.
  signal.throwIfAborted()
  const started = performance.now()
  try {
    const worker = await startEngine()
    worker.postMessage({ cmd: 'writefile', url: MAIN, src: tex })
    for (let passes = 1; ; passes++) {
      const { log, pdf } = await pass(worker)
      const result = compileResult(log, pdf, passes, Math.round(performance.now() - started))
      if (result.outcome === 'ok') {
        warm = true
        // Cancelling waits for the pass in hand: stopping the engine would cost
        // the next compile its warm start.
        if (!signal.aborted && result.parsed.rerun && passes < MAX_PASSES) continue
        return result
      }
      if (result.parsed.errors.length) warm = true
      // No error to show means TeX never got going, as when its files did not
      // arrive, so begin again next time.
      else stopEngine()
      // A failed run can leave a broken .aux behind.
      if (warm) worker.postMessage({ cmd: 'flushcache' })
      return result
    }
  } catch (error) {
    stopEngine()
    throw error
  }
}

export const browserEngine: CvCompiler = {
  label: 'SwiftLaTeX pdfTeX in this browser',
  source: { license: 'AGPL-3.0', licenseUrl: `${ENGINE_BASE}LICENSE.txt`, url: 'https://github.com/SwiftLaTeX/SwiftLaTeX/tree/v20022022' },
  slowStart: 'The first compile downloads the TeX engine, about 8 MB, so it takes longer than the ones after it.',
  compile(tex, signal) {
    const next = queue.then(() => compile(tex, signal))
    queue = next.catch(() => undefined)
    return next
  },
}
