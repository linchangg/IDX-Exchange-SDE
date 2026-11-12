import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PropertyFilters from '../src/components/PropertyFilters.jsx'

afterEach(cleanup)

describe('PropertyFilters', () => {
  it('renders all six filter inputs', () => {
    render(<PropertyFilters onSearch={vi.fn()} onClear={vi.fn()} />)

    for (const label of [
      'City',
      'ZIP code',
      'Minimum price',
      'Maximum price',
      'Bedrooms',
      'Bathrooms',
    ]) {
      expect(screen.getByLabelText(label)).toBeTruthy()
    }
  })

  it('submits the current filter values', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<PropertyFilters onSearch={onSearch} onClear={vi.fn()} />)

    await user.type(screen.getByLabelText('City'), 'Seattle')
    await user.type(screen.getByLabelText('ZIP code'), '98101')
    await user.type(screen.getByLabelText('Minimum price'), '300000')
    await user.type(screen.getByLabelText('Maximum price'), '700000')
    await user.selectOptions(screen.getByLabelText('Bedrooms'), '3')
    await user.selectOptions(screen.getByLabelText('Bathrooms'), '2.5')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledWith({
      city: 'Seattle',
      zipcode: '98101',
      minPrice: '300000',
      maxPrice: '700000',
      beds: '3',
      baths: '2.5',
    })
  })

  it('resets all inputs and calls onClear', async () => {
    const user = userEvent.setup()
    const onClear = vi.fn()
    render(<PropertyFilters onSearch={vi.fn()} onClear={onClear} />)

    await user.type(screen.getByLabelText('City'), 'Seattle')
    await user.type(screen.getByLabelText('ZIP code'), '98101')
    await user.type(screen.getByLabelText('Minimum price'), '300000')
    await user.type(screen.getByLabelText('Maximum price'), '700000')
    await user.selectOptions(screen.getByLabelText('Bedrooms'), '3')
    await user.selectOptions(screen.getByLabelText('Bathrooms'), '2.5')
    await user.click(screen.getByRole('button', { name: 'Clear Filters' }))

    for (const label of [
      'City',
      'ZIP code',
      'Minimum price',
      'Maximum price',
      'Bedrooms',
      'Bathrooms',
    ]) {
      expect(screen.getByLabelText(label).value).toBe('')
    }
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})
