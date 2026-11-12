import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PropertyMap from '../src/components/PropertyMap.jsx'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('PropertyMap', () => {
  it('embeds the coordinates and links to Google Maps directions', () => {
    vi.stubEnv('REACT_APP_GOOGLE_MAPS_API_KEY', 'test-maps-key')
    render(
      <PropertyMap
        address="123 Example Street"
        latitude="47.6062"
        longitude="-122.3321"
      />,
    )

    const iframe = screen.getByTitle('Map showing 123 Example Street')
    const embedUrl = new URL(iframe.getAttribute('src'))
    expect(embedUrl.origin).toBe('https://www.google.com')
    expect(embedUrl.pathname).toBe('/maps/embed/v1/place')
    expect(embedUrl.searchParams.get('key')).toBe('test-maps-key')
    expect(embedUrl.searchParams.get('q')).toBe('47.6062,-122.3321')
    expect(embedUrl.searchParams.get('zoom')).toBe('15')

    const directionsUrl = new URL(screen.getByRole('link', { name: 'Get directions' }).href)
    expect(directionsUrl.searchParams.get('destination')).toBe('47.6062,-122.3321')
    expect(directionsUrl.searchParams.get('api')).toBe('1')
  })

  it('does not render a map when either coordinate is missing', () => {
    render(<PropertyMap latitude={47.6} longitude={null} />)
    expect(screen.queryByTitle(/Map showing/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Get directions' })).toBeNull()
  })

  it('shows a configuration message instead of embedding without an API key', () => {
    vi.stubEnv('REACT_APP_GOOGLE_MAPS_API_KEY', '')
    render(<PropertyMap latitude={47.6} longitude={-122.3} />)

    expect(screen.queryByTitle(/Map showing/)).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('REACT_APP_GOOGLE_MAPS_API_KEY')
  })
})
