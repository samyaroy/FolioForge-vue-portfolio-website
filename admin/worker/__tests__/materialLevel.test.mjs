import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choiceOptions, listFieldsDraft, matchChoice, NO_CHOICE, serializeListFields } from '../../src/lib/listFields.ts'
import { entryFields, listChoicesOf, listFieldsOf } from '../../../src/config/entryFields.ts'

test('a study material offers its level as a menu', () => {
  const choices = listChoicesOf(entryFields.studyMaterial).materials.level
  assert.deepEqual(choiceOptions('', choices).map(option => option.value), [NO_CHOICE, 'beginner', 'advanced'])
  assert.equal(matchChoice(' Advanced ', choices), 'advanced')
  assert.equal(matchChoice('', choices), '')
  // A level the site does not know stays visible until it is changed.
  assert.ok(choiceOptions('begginer', choices).some(option => option.value === 'begginer'))
})

test('choosing no level removes the key and leaves the rest of the material', () => {
  const columns = listFieldsOf(entryFields.studyMaterial).materials
  const materials = [{ title: 'A Probability Path', level: 'advanced', paid: 'true' }]
  const rows = listFieldsDraft(materials, columns)
  assert.deepEqual(serializeListFields(rows, materials, columns, 'materials'), materials)
  assert.deepEqual(serializeListFields([{ ...rows[0], level: '' }], materials, columns, 'materials'), [{ title: 'A Probability Path', paid: 'true' }])
})

test('paid is a Yes/No menu, and No removes the key', () => {
  const choices = listChoicesOf(entryFields.studyMaterial).materials.paid
  assert.deepEqual(choiceOptions('', choices), [{ value: NO_CHOICE, label: 'No' }, { value: 'true', label: 'Yes' }])
  const columns = listFieldsOf(entryFields.studyMaterial).materials
  const materials = [{ title: 'A Probability Path', paid: true }]
  const rows = listFieldsDraft(materials, columns)
  assert.equal(matchChoice(rows[0].paid, choices), 'true')
  assert.deepEqual(serializeListFields([{ ...rows[0], paid: '' }], materials, columns, 'materials'), [{ title: 'A Probability Path' }])
})
