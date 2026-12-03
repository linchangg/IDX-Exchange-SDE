const propertiesUrl = '/api/properties'
const filterParameters = ['city', 'zipcode', 'minPrice', 'maxPrice', 'beds', 'baths']

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function requestJson(url, options) {
  let response
  try {
    response = await fetch(url, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new ApiError(
      response.ok
        ? 'The server returned an invalid response.'
        : `Request failed with status ${response.status}.`,
      response.status,
    )
  }

  if (!response.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`
    throw new ApiError(message, response.status)
  }

  return data
}

export async function fetchProperties({
  limit = 20,
  offset = 0,
  filters = {},
  sortBy,
  sortOrder,
  signal,
} = {}) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  for (const name of filterParameters) {
    const value = filters[name]
    if (value === null || value === undefined) continue
    const normalizedValue = String(value).trim()
    if (normalizedValue) query.set(name, normalizedValue)
  }
  if (sortBy) query.set('sortBy', sortBy)
  if (sortBy && sortOrder) query.set('sortOrder', sortOrder)

  const data = await requestJson(`${propertiesUrl}?${query}`, { signal })

  if (
    !data ||
    !Array.isArray(data.results) ||
    !Number.isSafeInteger(data.total) ||
    data.total < 0
  ) {
    throw new ApiError('The server returned properties in an unexpected format.')
  }

  return data
}

export async function fetchPropertyDetail(id, { signal } = {}) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('A property listing ID is required.')
  }
  const data = await requestJson(`${propertiesUrl}/${encodeURIComponent(id)}`, { signal })
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError('The server returned property details in an unexpected format.')
  }
  return data
}

export async function fetchPropertyOpenHouses(id, { signal } = {}) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('A property listing ID is required.')
  }
  const data = await requestJson(
    `${propertiesUrl}/${encodeURIComponent(id)}/openhouses`,
    { signal },
  )
  if (!Array.isArray(data)) {
    throw new ApiError('The server returned open houses in an unexpected format.')
  }
  return data
}
