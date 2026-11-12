import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/App.jsx'
import {
  fetchProperties,
  fetchPropertyDetail,
  fetchPropertyOpenHouses,
} from '../src/api/client.js'

vi.mock('../src/api/client.js', () => ({
  fetchProperties: vi.fn(),
  fetchPropertyDetail: vi.fn(),
  fetchPropertyOpenHouses: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('application routes', () => {
  it('renders the listings page at the root route', async () => {
    fetchProperties.mockResolvedValue({ total: 0, results: [] })

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('region', { name: 'Find your place' })).toBeTruthy()
    expect(fetchProperties).toHaveBeenCalled()
  })

  it('renders the property detail route', async () => {
    fetchPropertyDetail.mockResolvedValue({ L_ListingID: 'abc-123', L_Address: '1 Main St' })
    fetchPropertyOpenHouses.mockResolvedValue([])

    render(
      <MemoryRouter initialEntries={['/property/abc-123']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: '1 Main St' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to listings' }).getAttribute('href')).toBe('/')
  })

  it('navigates to the detail route from a property card', async () => {
    fetchProperties.mockResolvedValue({
      total: 1,
      results: [{
        L_ListingID: 'abc-123',
        L_Address: '1 Main St',
        L_Photos: [],
        L_SystemPrice: 500000,
      }],
    })
    fetchPropertyDetail.mockResolvedValue({ L_ListingID: 'abc-123', L_Address: '1 Main St' })
    fetchPropertyOpenHouses.mockResolvedValue([])

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await screen.findByText('1 Main St')
    await userEvent.setup().click(screen.getByRole('link', { name: 'View details for 1 Main St' }))
    expect(await screen.findByRole('heading', { name: '1 Main St' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to listings' }).getAttribute('href')).toBe('/')
  })
})
