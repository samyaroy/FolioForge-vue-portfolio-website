import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserEngine } from '../../src/cv/compile/browserEngine.ts'
import { compileResult, downloadablePdf } from '../../src/cv/compile/compiler.ts'

const output = 'Output written on main.pdf (1 page, 3 bytes).'
const pdf = new Uint8Array([1, 2, 3])

test('a zero-page log overrides leftover PDF bytes', () => {
  const result = compileResult('No pages of output.', pdf, 1, 10)
  assert.equal(result.outcome, 'failed')
  assert.equal(result.pdf, null)
  assert.equal(compileResult(output, new Uint8Array(), 1, 10).outcome, 'failed')
})

test('only a successful PDF for the current source is downloadable', () => {
  const result = compileResult(output, pdf, 1, 10)
  const ready = { result, running: false, outdated: false, error: null }
  assert.equal(downloadablePdf(ready, true), pdf)
  assert.equal(downloadablePdf(ready, false), null)
  for (const change of [
    { running: true }, { outdated: true }, { error: 'Timeout' }, { result: null },
    { result: { ...result, outcome: 'errors' } }, { result: { ...result, outcome: 'failed' } },
  ]) assert.equal(downloadablePdf({ ...ready, ...change }, true), null)
})

test('the worker clears previous files between documents but keeps them for reruns', async () => {
  const commands = []
  const logs = [output, 'No pages of output.', 'Label(s) may have changed.\n' + output, output]
  const { Worker, location } = globalThis
  globalThis.location = { origin: 'https://example.test' }
  globalThis.Worker = class {
    constructor() { this.send({ result: 'ok' }) }
    send(data) { queueMicrotask(() => this.onmessage?.({ data })) }
    postMessage({ cmd }) {
      commands.push(cmd)
      if (cmd === 'compilelatex') {
        const log = logs.shift()
        this.send({ cmd: 'compile', result: 'ok', log, pdf: pdf.buffer })
      }
    }
  }
  try {
    const compile = source => browserEngine.compile(source, new AbortController().signal)
    assert.equal((await compile('first')).outcome, 'ok')
    assert.equal((await compile('empty')).pdf, null)
    const recovered = await compile('references')
    assert.equal(recovered.outcome, 'ok')
    assert.equal(recovered.passes, 2)
    assert.deepEqual(commands, [
      'settexliveurl', 'setmainfile',
      'flushcache', 'writefile', 'compilelatex',
      'flushcache', 'writefile', 'compilelatex',
      'flushcache', 'writefile', 'compilelatex', 'compilelatex',
    ])
  } finally {
    if (Worker === undefined) delete globalThis.Worker
    else globalThis.Worker = Worker
    if (location === undefined) delete globalThis.location
    else globalThis.location = location
  }
})
