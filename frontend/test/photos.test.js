import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstPhotoUrl } from '../src/utils/propertyUtils.js'

test('firstPhotoUrl returns the first URL from a JSON photo array', () => {
  assert.equal(
    firstPhotoUrl('["https://images.example/first.jpg","https://images.example/second.jpg"]'),
    'https://images.example/first.jpg',
  )
})

test('firstPhotoUrl skips unusable entries and returns the first valid URL', () => {
  assert.equal(
    firstPhotoUrl(['', null, 'not a URL', 'javascript:alert(1)', 'https://images.example/home.jpg']),
    'https://images.example/home.jpg',
  )
})

test('firstPhotoUrl safely handles missing, null, malformed, and non-array data', () => {
  for (const value of [undefined, null, '', '{bad json', 'null', '{}', 42]) {
    assert.equal(firstPhotoUrl(value), null)
  }
})
