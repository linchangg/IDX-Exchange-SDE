import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PropertyDetailPage from '../src/pages/PropertyDetailPage.jsx'
import { fetchPropertyDetail, fetchPropertyOpenHouses } from '../src/api/client.js'

vi.mock('../src/api/client.js', () => ({
  fetchPropertyDetail: vi.fn(),
  fetchPropertyOpenHouses: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const listing = {
  L_ListingID: 'test-123',
  L_Address: '123 Example Street',
  L_City: 'Seattle',
  L_State: 'WA',
  L_Zip: '98101',
  L_SystemPrice: 725000,
  L_Keyword2: 3,
  LM_Dec_3: 2.5,
  LM_Int2_3: 1800,
  YearBuilt: 2005,
  L_Type_: 'Single Family',
  L_Status: 'Active',
  L_Remarks: 'Bright home with a garden.',
  L_Photos: '["https://images.example/home.jpg"]',
  L_Keyword1: '5,000 sqft',
  L_Keyword5: 2,
  Flooring: 'Hardwood',
  SubdivisionName: 'Greenwood',
  LMD_MP_Latitude: 47.6062,
  LMD_MP_Longitude: -122.3321,
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/property/test-123']}>
      <Routes>
        <Route path="/property/:id" element={<PropertyDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PropertyDetailPage', () => {
  it('renders property fields and parses open-house remarks from all_data JSON', async () => {
    fetchPropertyDetail.mockResolvedValue(listing)
    fetchPropertyOpenHouses.mockResolvedValue([
      JSON.stringify({
        OpenHouseId: 'oh-1',
        OpenHouseDate: '2026-11-15',
        OpenHouseStartTime: '2026-11-15T13:00:00-08:00',
        OpenHouseEndTime: '2026-11-15T15:30:00-08:00',
        OpenHouseRemarks: 'Please use the side entrance.',
      }),
    ])

    renderDetail()

    expect(await screen.findByRole('heading', { name: '123 Example Street' })).toBeTruthy()
    expect(screen.getByText('$725,000')).toBeTruthy()
    expect(screen.getByText('Bright home with a garden.')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('2,005')).toBeTruthy()
    expect(screen.getByText('Please use the side entrance.')).toBeTruthy()
    expect(screen.getByText('1:00 PM – 3:30 PM')).toBeTruthy()
    expect(fetchPropertyOpenHouses).toHaveBeenCalledWith(
      'test-123',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it('shows a useful error when the listing cannot be fetched', async () => {
    fetchPropertyDetail.mockRejectedValue(new Error('Property not found'))
    fetchPropertyOpenHouses.mockResolvedValue([])

    renderDetail()

    expect((await screen.findByRole('alert')).textContent).toContain('Property not found')
  })

  it('shows the empty open-house state', async () => {
    fetchPropertyDetail.mockResolvedValue(listing)
    fetchPropertyOpenHouses.mockResolvedValue([])

    renderDetail()

    expect(await screen.findByText('No open houses scheduled')).toBeTruthy()
  })
})
