import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatCoordinates, routeTitle } from '../src/views/Travel/components/routeTitle.ts'

const center = { lat: 30, lng: 79 }
const stops = [
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
]

test('the title names the place and takes the coordinates of its stop', () => {
  assert.deepEqual(routeTitle({ location: 'Hyderabad, Telangana' }, stops, center), {
    name: 'Hyderabad', region: 'Telangana', coordinates: '17.3850° N / 78.4867° E',
  })
})

test('a region that is no stop takes the coordinates of the map centre', () => {
  assert.deepEqual(routeTitle({ location: 'Uttarakhand' }, stops, center), {
    name: 'Uttarakhand', region: '', coordinates: '30.0000° N / 79.0000° E',
  })
})

test('a trip without a location is named after its last stop', () => {
  assert.equal(routeTitle({}, stops, center).name, 'Hyderabad')
  assert.equal(formatCoordinates({ lat: -1.5, lng: -2 }), '1.5000° S / 2.0000° W')
})
