import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadCvContent } from '../../scripts/cvContent.mjs'
import { canonicalJson, inputHash } from '../../src/cv/hash.ts'
import { UnsupportedCharacterError, escapeText, hrefTarget } from '../../src/cv/latex/escape.ts'
import { markupToLatex, periodToLatex } from '../../src/cv/latex/markup.ts'
import { renderTex } from '../../src/cv/render.ts'
import { applyApplication, linkLabel, resolvePreset } from '../../src/cv/resolve.ts'
import { buildInputSchema } from '../../src/cv/schema.ts'

const content = await loadCvContent()

function build(id, edit = preset => preset) {
  const preset = edit(structuredClone(content.presets.find(entry => entry.id === id)))
  const input = resolvePreset(preset, content.context)
  return { input, tex: renderTex(input) }
}

test('every LaTeX special character is escaped, so authored text never becomes a command', () => {
  assert.equal(escapeText('100% & #1 $5 a_b {x} ~ ^ \\input'), '100\\% \\& \\#1 \\$5 a\\_b \\{x\\} \\textasciitilde{} \\textasciicircum{} \\textbackslash{}input')
  assert.equal(escapeText('18–25, Kolkata’s, R², “q”…'), "18--25, Kolkata's, R\\textsuperscript{2}, ``q''\\ldots{}")
  assert.equal(escapeText('Café Müller'), 'Café Müller')
  assert.throws(() => escapeText('naïve 😀'), UnsupportedCharacterError)
  assert.throws(() => escapeText('শ'), /U\+09B6/)
})

test('only https and mailto become links, with what hyperref needs escaped', () => {
  assert.equal(hrefTarget('https://scholar.google.com/citations?user=x&hl=en'), 'https://scholar.google.com/citations?user=x\\&hl=en')
  assert.equal(hrefTarget('https://github.com/a/MLP_P-t1_2026'), 'https://github.com/a/MLP\\_P-t1\\_2026')
  assert.equal(hrefTarget('https://example.com/a b#c'), 'https://example.com/a\\%20b\\#c')
  assert.equal(hrefTarget('mailto:someone@example.com'), 'mailto:someone@example.com')
  for (const unsafe of ['javascript:alert(1)', 'http://example.com', 'file:///etc/passwd', 'not a url']) {
    assert.equal(hrefTarget(unsafe), undefined, unsafe)
  }
})

test('site markup becomes LaTeX, read by the site\'s own parsers', () => {
  assert.equal(markupToLatex('Built **FastAPI** and *fast* __APIs__ ***both***'), 'Built \\textbf{FastAPI} and \\textit{fast} \\underline{APIs} \\textbf{\\textit{both}}')
  assert.equal(markupToLatex('at `IIT Madras`'), 'at \\textbf{IIT Madras}')
  assert.equal(markupToLatex('[Upatto](https://ideas-tih.org/x) and [bad](javascript:void)'), '\\href{https://ideas-tih.org/x}{Upatto} and bad')
  assert.equal(markupToLatex('Mentored 13 interns @see[See the projects](/teachings?tab=projects)'), 'Mentored 13 interns')
  assert.equal(markupToLatex('Met [[Prof. X|Person]]<br>later'), 'Met Prof. X later')
  assert.equal(periodToLatex('Oct 2025 - Aug 2026'), 'Oct 2025 -- Aug 2026')
})

test('a link is labelled by what it points at', () => {
  assert.equal(linkLabel('https://github.com/22f2001443/MessyMashup-dl-genai-peoject'), 'Repo: MessyMashup-dl-genai-peoject')
  assert.equal(linkLabel('https://doi.org/10.13140/RG.2.2.16657.13926'), 'DOI: 10.13140/RG.2.2.16657.13926')
  assert.equal(linkLabel('https://www.example.com/x'), 'example.com')
})

test('the committed CV content parses and validates against the portfolio', () => {
  assert.deepEqual(content.issues, [])
  assert.deepEqual(content.presets.map(preset => preset.id), ['sample-resume', 'sample-academic'])
})

test('every preset resolves to a build input the Worker would accept unchanged', () => {
  for (const preset of content.presets) {
    const input = resolvePreset(preset, content.context)
    assert.deepEqual(buildInputSchema.parse(input), input, preset.id)
  }
})

test('facts come from the portfolio, so the CV and the site cannot disagree', () => {
  const { input, tex } = build('sample-resume')
  const experience = input.sections.find(section => section.kind === 'experience').items[0]
  assert.equal(experience.title, 'Example Analytics')
  assert.equal(experience.period, '2025 - Present')
  const study = input.sections.find(section => section.kind === 'projects').items[0]
  assert.deepEqual([study.title, study.subtitle], ['Survey Methods Study', 'Comparing Two Sampling Plans'])
  assert.equal(study.link.url, 'https://example.com/study-repository')
  assert.match(tex, /Built an interactive dashboard for a simulated community survey/)
})

test('a preset prints the wording it prefers, and text where a row has none', () => {
  const summary = name => build(name).input.sections.find(section => section.kind === 'summary').text
  assert.match(summary('sample-resume'), /^Data analyst with experience/)
  assert.match(summary('sample-academic'), /^Research assistant with experience/)
  const languages = name => build(name).input.sections.find(section => section.kind === 'skills').rows.find(row => row.label === 'Languages').text
  assert.equal(languages('sample-academic'), 'Python, SQL, JavaScript')
  assert.equal(languages('sample-resume'), 'Python, SQL, TypeScript')
})

test('compact projects use their short forms; full ones split "Name: what it is"', () => {
  const projects = build('sample-resume').input.sections.find(section => section.kind === 'projects').items
  const dashboard = projects.find(item => item.key.endsWith('#sample-dashboard'))
  assert.deepEqual([dashboard.style, dashboard.title, dashboard.context], ['compact', 'Survey Dashboard', 'Example Analytics'])
  assert.equal(dashboard.subtitle, undefined)
  const study = projects.find(item => item.key.endsWith('#sample-research'))
  assert.deepEqual([study.title, study.subtitle], ['Survey Methods Study', 'Comparing Two Sampling Plans'])
})

test('two roles at one employer share its heading', () => {
  const { tex } = build('sample-academic')
  assert.equal((tex.match(/\\cvHeading\{Example Analytics/g) ?? []).length, 1)
  assert.match(tex, /\\cvSubHeading\{Research Assistant\}\{June 2024 -- August 2024\}/)
})

test('rendering is deterministic and the hash ignores where content came from', async () => {
  const first = build('sample-academic')
  const second = build('sample-academic')
  assert.equal(first.tex, second.tex)
  const moved = { ...first.input, source: { v1Sha: 'f'.repeat(40), pending: true } }
  assert.equal(await inputHash(moved), await inputHash(first.input))
  const reordered = JSON.parse(canonicalJson(first.input))
  assert.equal(await inputHash(reordered), await inputHash(first.input))
  const edited = build('sample-academic', preset => ({ ...preset, prefer: [] }))
  assert.notEqual(await inputHash(edited.input), await inputHash(first.input))
})

test('authored LaTeX is printed, never run', () => {
  const library = structuredClone(content.context.library)
  library.summaries[0].text = 'Ran \\input{/etc/passwd} & $x$ at 100%'
  const input = resolvePreset(content.presets[0], { ...content.context, library })
  assert.match(renderTex(input), /\\cvSummary\{Ran \\textbackslash\{\}input\\\{\/etc\/passwd\\\} \\& \\\$x\\\$ at 100\\%\}/)
})

test('template options reach the document, with defaults for any left out', () => {
  assert.match(build('sample-resume').tex, /\\newcommand\{\\cvBulletSize\}\{\\footnotesize\}\n\\newcommand\{\\cvBodySize\}\{\\small\}/)
  assert.match(build('sample-academic').tex, /\\newcommand\{\\cvBulletSize\}\{\\small\}\n\\newcommand\{\\cvBodySize\}\{\\normalsize\}/)
})

test('an application build lays its patch over the base preset', () => {
  const base = content.presets.find(preset => preset.id === 'sample-resume')
  const application = {
    id: '01J9XYZ0000000000000000000', base: 'sample-resume', organization: 'Example University', purpose: 'Research internship',
    patch: { variants: { 'sample-skills': 'technical' } }, createdAt: '2026-10-04T00:42:13+05:30',
  }
  const patched = applyApplication(base, application)
  assert.deepEqual(patched.variants, { 'sample-skills': 'technical' })
  assert.equal(patched.template_options, base.template_options)
  const input = resolvePreset(base, content.context, application)
  assert.deepEqual(input.application, { organization: 'Example University', purpose: 'Research internship' })
  assert.equal(input.sections.find(section => section.kind === 'skills').rows[0].text, 'Python, SQL, JavaScript')
})
