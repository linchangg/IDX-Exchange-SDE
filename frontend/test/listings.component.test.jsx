import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { ListingsPage } from '../src/App.jsx'
import { fetchProperties } from '../src/api/client.js'

vi.mock('../src/api/client.js', () => ({
  fetchProperties: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

function response(address, total = 1, count = 1) {
  return {
    total,
    results: Array.from({ length: count }, (_, index) => {
      const listingId = `${address}-${index + 1}`
      return {
        L_ListingID: listingId,
        L_Address: count === 1 ? address : `Property ${listingId}`,
        L_City: 'Seattle',
        L_State: 'WA',
        L_Photos: [],
      }
    }),
  }
}

function renderListingsPage() {
  return render(
    <MemoryRouter>
      <ListingsPage />
    </MemoryRouter>,
  )
}

describe('ListingsPage filter requests', () => {
  it('does not show results from an older search after clearing and starting another search', async () => {
    const pendingRequests = new Map()
    fetchProperties.mockImplementation(({ filters, signal }) => {
      const city = filters.city || 'clear'
      if (city === 'clear' && !pendingRequests.has('initial')) {
        pendingRequests.set('initial', true)
        return Promise.resolve({ total: 0, results: [] })
      }

      return new Promise((resolve) => {
        pendingRequests.set(city, { resolve, signal })
      })
    })

    const user = userEvent.setup()
    renderListingsPage()
    await screen.findByText('No properties are available right now.')

    await user.type(screen.getByLabelText('City'), 'Seattle')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(pendingRequests.has('Seattle')).toBe(true))

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }))
    await waitFor(() => expect(pendingRequests.has('clear')).toBe(true))

    await user.type(screen.getByLabelText('City'), 'Portland')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(pendingRequests.has('Portland')).toBe(true))

    await act(async () => pendingRequests.get('Portland').resolve(response('Portland home')))
    expect(await screen.findByText('Portland home')).toBeTruthy()
    expect(pendingRequests.get('Seattle').signal.aborted).toBe(true)
    expect(pendingRequests.get('clear').signal.aborted).toBe(true)

    await act(async () => {
      pendingRequests.get('Seattle').resolve(response('Seattle home'))
      pendingRequests.get('clear').resolve(response('Stale unfiltered home'))
    })

    expect(screen.getByText('Portland home')).toBeTruthy()
    expect(screen.queryByText('Seattle home')).toBeNull()
    expect(screen.queryByText('Stale unfiltered home')).toBeNull()
  })

  it('keeps filters when changing pages, updates the summary, and resets to page one on a new search', async () => {
    fetchProperties.mockImplementation(({ offset }) =>
      Promise.resolve(response(`page-${offset / 20 + 1}`, 45, 20)),
    )
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    const user = userEvent.setup()
    renderListingsPage()
    expect(await screen.findByText('Showing 1-20 of 45 properties')).toBeTruthy()

    await user.type(screen.getByLabelText('City'), 'Seattle')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('Showing 1-20 of 45 properties')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(await screen.findByText('Showing 21-40 of 45 properties')).toBeTruthy()
    expect(fetchProperties).toHaveBeenLastCalledWith(
      expect.objectContaining({
        offset: 20,
        filters: expect.objectContaining({ city: 'Seattle' }),
      }),
    )
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })

    await user.clear(screen.getByLabelText('City'))
    await user.type(screen.getByLabelText('City'), 'Portland')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('Showing 1-20 of 45 properties')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page')
    expect(fetchProperties).toHaveBeenLastCalledWith(
      expect.objectContaining({
        offset: 0,
        filters: expect.objectContaining({ city: 'Portland' }),
      }),
    )
  })

  it('preserves sorting across pages and resets it when filters are applied', async () => {
    fetchProperties.mockImplementation(({ offset }) =>
      Promise.resolve(response(`page-${offset / 20 + 1}`, 45, 20)),
    )
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    const user = userEvent.setup()
    renderListingsPage()
    expect(await screen.findByText('Showing 1-20 of 45 properties')).toBeTruthy()

    await user.selectOptions(screen.getByLabelText('Sort by'), 'L_SystemPrice')
    await user.selectOptions(screen.getByLabelText('Order'), 'DESC')
    expect(fetchProperties).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: 'L_SystemPrice', sortOrder: 'DESC', offset: 0 }),
    )

    await user.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(fetchProperties).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: 'L_SystemPrice', sortOrder: 'DESC', offset: 20 }),
    )

    await user.type(screen.getByLabelText('City'), 'Seattle')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(fetchProperties).toHaveBeenLastCalledWith(
      expect.objectContaining({ sortBy: '', sortOrder: 'ASC', offset: 0 }),
    )
    expect(screen.getByLabelText('Sort by').value).toBe('')
    expect(screen.getByLabelText('Order').value).toBe('ASC')
  })

  it('hides pagination when there is only one page of results', async () => {
    fetchProperties.mockResolvedValue(response('Only property', 1))

    renderListingsPage()

    expect(await screen.findByText('Showing 1-1 of 1 properties')).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull()
  })
})
