import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadCvContent } from '../../scripts/cvContent.mjs'
import { collectionEntries, entryIds } from '../../src/cv/collections.ts'
import { bulletsOf, candidates, move, newPreset, presetRow, unnamedCount, updateItem } from '../../src/cv/editing.ts'
import { describeRef } from '../../src/cv/resolve.ts'
import { cvPresetSchema } from '../../src/cv/schema.ts'
import { templates } from '../../src/cv/templates/index.ts'
import { validateCv } from '../../src/cv/validate.ts'

const content = await loadCvContent()
const { library, portfolio } = content.context

test('a preset the builder saves parses back to the same preset', () => {
  for (const preset of content.presets) {
    assert.deepEqual(cvPresetSchema.parse(presetRow(preset)), preset, preset.id)
  }
})

test('a saved preset leaves defaults out, as the hand-written ones do', () => {
  const row = presetRow(content.presets.find(preset => preset.id === 'sample-resume'))
  assert.equal('template_options' in row, false)
  assert.equal('prefer' in row, false)
  assert.equal('variants' in row, false)
  assert.deepEqual(row.sections[0], { kind: 'summary', items: ['sample-summary'] })
  assert.deepEqual(row.sections[3].items.at(-1), { ref: 'projects-publications/technical#sample-dashboard', style: 'compact' })
})

test('edits return a new preset and leave the original alone', () => {
  const preset = content.presets.find(entry => entry.id === 'sample-resume')
  const before = JSON.stringify(preset)
  const ref = 'home/experience#sample-analyst'
  const edited = updateItem(preset, 2, ref, item => ({ ...item, bullets: item.bullets.filter(id => id !== 'sample-review-bullet') }))
  assert.equal(JSON.stringify(preset), before)
  assert.deepEqual(edited.sections[2].items[0].bullets, ['sample-dashboard-bullet'])
  assert.deepEqual(move(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c'])
  assert.deepEqual(move(['a', 'b', 'c'], 2, 5), ['a', 'b', 'c'])
})

test('a section offers what it may draw from, and counts what has no id yet', () => {
  const projects = candidates('projects', library, portfolio)
  assert.ok(projects.includes('projects-publications/research#sample-research'))
  assert.ok(projects.includes('sample-cv-project'), 'CV-only entries may join any item section')
  assert.ok(!projects.some(ref => ref.startsWith('home/education')))
  assert.deepEqual(candidates('interests', library, portfolio).slice(0, 2), ['sample-interest'])
  assert.ok(unnamedCount('projects', portfolio) > 0, 'one sample project has no id yet')
  assert.equal(unnamedCount('skills', portfolio), 0)
  assert.deepEqual(bulletsOf('sample-cv-project', library).map(bullet => bullet.id), ['sample-reporting-bullet'])
})

test('a reference is described by the facts a CV would print', () => {
  assert.deepEqual(describeRef('home/education#sample-degree', content.context), {
    title: 'Example University', detail: 'Bachelor of Science in Data Science · 2021 - 2025',
  })
  assert.equal(describeRef('home/education#nope', content.context), undefined)
  assert.equal(describeRef('no-such-entry', content.context), undefined)
})

test('collections are read through registry keys, selectors and all', () => {
  const data = { groups: [{ title: 'a', entries: [{ id: 'x' }] }, { title: 'b', entries: [{ id: 'y' }, { name: 'no id' }] }] }
  assert.deepEqual(collectionEntries(data, ['groups[title=b].entries']), [{ id: 'y' }, { name: 'no id' }])
  assert.deepEqual(collectionEntries(data, ['groups.*.entries']).length, 3)
  assert.deepEqual([...entryIds(collectionEntries(data, ['groups.*.entries']))], ['x', 'y'])
  assert.deepEqual(collectionEntries(data, ['missing.path']), [])
})

test('a copied CV publishes into the first folder of its source, under its own name', () => {
  const original = content.presets.find(preset => preset.id === 'sample-resume')
  const source = { ...original, drive: [{ folder: 'Example Resumes' }, { folder: 'Applications', name: 'Example Source' }] }
  const fields = { id: 'sample-copy', name: 'Copy of Example Resume', filename: 'Example-Resume-Copy' }
  const copy = newPreset(fields, source, { template: 'resume-v1', header: [] })
  assert.deepEqual(copy.drive, [{ folder: 'Example Resumes' }])
  assert.equal(source.drive.length, 2)
  assert.deepEqual(newPreset(fields, undefined, { template: 'resume-v1', header: [] }).drive, [])
  assert.deepEqual(presetRow(source).drive[1], { folder: 'Applications', name: 'Example Source' })
})

test('two targets that would write one Drive file are refused', () => {
  const original = content.presets.find(preset => preset.id === 'sample-resume')
  const source = { ...original, drive: [{ folder: 'Example Resumes' }] }
  const duplicate = { ...source, id: 'duplicate', filename: 'Example-Resume-Copy', drive: [{ folder: 'Example Resumes', name: source.filename }] }
  const presets = content.presets.map(preset => preset.id === source.id ? source : preset)
  const issues = validateCv({ library, presets: [...presets, duplicate], templates })
  assert.deepEqual(issues.map(issue => issue.path), ['presets.yml/presets/duplicate/drive/0'])
  assert.match(issues[0].message, /already published by sample-resume/)
  assert.deepEqual(validateCv({ library, presets: content.presets, templates }), [], 'the committed presets publish distinct files')
})
