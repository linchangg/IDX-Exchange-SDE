import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PropertyCard from '../src/components/PropertyCard.jsx'

afterEach(cleanup)

const property = {
  L_ListingID: 'listing-123',
  L_Address: '123 Example Street',
  L_City: 'Seattle',
  L_State: 'WA',
  L_SystemPrice: 500000,
  L_Keyword2: 3,
  LM_Dec_3: 2,
  LM_Int2_3: 1600,
  L_Photos: JSON.stringify([
    'https://images.example/one.jpg',
    'https://images.example/two.jpg',
  ]),
}

describe('PropertyImageCarousel in a property card', () => {
  it('cycles photos and displays the counter without triggering card navigation', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<PropertyCard property={property} />} />
          <Route path="/property/:id" element={<p>Property detail route</p>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('1 / 2')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next photo' }))
    expect(screen.getByText('2 / 2')).toBeTruthy()
    expect(screen.queryByText('Property detail route')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Previous photo' }))
    expect(screen.getByText('1 / 2')).toBeTruthy()

    await user.click(screen.getByRole('link', { name: 'View details for 123 Example Street' }))
    expect(screen.getByText('Property detail route')).toBeTruthy()
  })

  it('does not show carousel controls for a single photo', () => {
    render(
      <MemoryRouter>
        <PropertyCard
          property={{ ...property, L_Photos: '["https://images.example/one.jpg"]' }}
        />
      </MemoryRouter>,
    )

    expect(screen.queryByRole('button', { name: 'Next photo' })).toBeNull()
    expect(screen.queryByText('1 / 1')).toBeNull()
  })
})
