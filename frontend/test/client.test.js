import assert from 'node:assert/strict'
import { afterEach, test } from 'vitest'
import {
  ApiError,
  fetchProperties,
  fetchPropertyDetail,
  fetchPropertyOpenHouses,
} from '../src/api/client.js'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

test('fetchProperties returns results and sends pagination parameters', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify({ total: 1, limit: 1, offset: 0, results: [{ id: 7 }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const data = await fetchProperties({ limit: 1, offset: 0 })
  assert.equal(new URL(requestedUrl, 'http://localhost').pathname, '/api/properties')
  assert.equal(new URL(requestedUrl, 'http://localhost').searchParams.get('limit'), '1')
  assert.equal(JSON.stringify(data.results), JSON.stringify([{ id: 7 }]))
})

test('fetchProperties sends combined non-empty filters', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify({ total: 0, results: [] }), { status: 200 })
  }

  await fetchProperties({
    filters: {
      city: '  Seattle ',
      zipcode: '98101',
      minPrice: '300000',
      maxPrice: '700000',
      beds: '3',
      baths: '2.5',
    },
  })

  const query = new URL(requestedUrl, 'http://localhost').searchParams
  assert.equal(query.get('city'), 'Seattle')
  assert.equal(query.get('zipcode'), '98101')
  assert.equal(query.get('minPrice'), '300000')
  assert.equal(query.get('maxPrice'), '700000')
  assert.equal(query.get('beds'), '3')
  assert.equal(query.get('baths'), '2.5')
})

test('fetchProperties sends sorting parameters', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify({ total: 0, results: [] }), { status: 200 })
  }

  await fetchProperties({ sortBy: 'OnMarketDate', sortOrder: 'DESC' })

  const query = new URL(requestedUrl, 'http://localhost').searchParams
  assert.equal(query.get('sortBy'), 'OnMarketDate')
  assert.equal(query.get('sortOrder'), 'DESC')
})

test('fetchProperties omits empty filter values', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify({ total: 0, results: [] }), { status: 200 })
  }

  await fetchProperties({
    filters: {
      city: '',
      zipcode: '  ',
      minPrice: undefined,
      maxPrice: null,
      beds: '  ',
      baths: '',
    },
  })

  const query = new URL(requestedUrl, 'http://localhost').searchParams
  for (const name of ['city', 'zipcode', 'minPrice', 'maxPrice', 'beds', 'baths']) {
    assert.equal(query.has(name), false)
  }
})

test('fetchProperties reports backend error messages and HTTP status', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'Unable to fetch properties' }), { status: 500 })

  await assert.rejects(fetchProperties(), (error) => {
    assert.ok(error instanceof ApiError)
    assert.equal(error.status, 500)
    assert.match(error.message, /Unable to fetch properties/)
    return true
  })
})

test('fetchProperties gives a useful message when the backend is unreachable', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('connection refused')
  }

  await assert.rejects(fetchProperties(), /Could not reach the server/)
})

test('fetchProperties rejects unexpected response shapes', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ total: 1, results: null }), { status: 200 })

  await assert.rejects(fetchProperties(), /unexpected format/)
})

test('fetchPropertyDetail encodes the ID in its URL', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify({ L_ListingID: 'listing/1' }), { status: 200 })
  }

  const property = await fetchPropertyDetail('listing/1')
  assert.equal(requestedUrl, '/api/properties/listing%2F1')
  assert.equal(property.L_ListingID, 'listing/1')
})

test('fetchPropertyOpenHouses requests the listing open-house endpoint', async () => {
  let requestedUrl
  globalThis.fetch = async (url) => {
    requestedUrl = url
    return new Response(JSON.stringify(['{"OpenHouseDate":"2026-11-15"}']), {
      status: 200,
    })
  }

  const openHouses = await fetchPropertyOpenHouses('listing-1')
  assert.equal(requestedUrl, '/api/properties/listing-1/openhouses')
  assert.equal(openHouses.length, 1)
})

test('fetchPropertyOpenHouses rejects an unexpected response shape', async () => {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: 'not an array' }), { status: 200 })

  await assert.rejects(fetchPropertyOpenHouses('listing-1'), /unexpected format/)
})
