export function firstPhotoUrl(value) {
  return photoUrls(value)[0] ?? null
}

export function photoUrls(value) {
  let photos = value
  if (typeof value === 'string') {
    try {
      photos = JSON.parse(value)
    } catch {
      return []
    }
  }

  if (!Array.isArray(photos)) return []
  const validUrls = []
  for (const photo of photos) {
    if (typeof photo !== 'string' || photo.trim() === '') continue
    try {
      const url = new URL(photo)
      if (
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        !validUrls.includes(url.href)
      ) {
        validUrls.push(url.href)
      }
    } catch {
      // Skip malformed photo entries and keep any valid URLs.
    }
  }
  return validUrls
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === '') return 'Price unavailable'
  const price = Number(value)
  if (!Number.isFinite(price)) return 'Price unavailable'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(price)
}

export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString() : '—'
}
