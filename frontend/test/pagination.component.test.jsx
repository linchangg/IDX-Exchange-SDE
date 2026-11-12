import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pagination } from '../src/components/Pagination.jsx'

afterEach(cleanup)

describe('Pagination', () => {
  it('disables Previous on the first page and navigates to a selected page', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const { rerender } = render(
      <Pagination currentPage={1} totalPages={4} onPageChange={onPageChange} />,
    )

    expect(screen.getByRole('button', { name: 'Previous' }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Next' }).disabled).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(onPageChange).toHaveBeenLastCalledWith(2)
    await user.click(screen.getByRole('button', { name: 'Page 3' }))
    expect(onPageChange).toHaveBeenCalledWith(3)

    rerender(<Pagination currentPage={3} totalPages={4} onPageChange={onPageChange} />)
    expect(screen.getByRole('button', { name: 'Page 3' }).getAttribute('aria-current')).toBe('page')
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(onPageChange).toHaveBeenLastCalledWith(2)
  })

  it('disables Next on the last page', () => {
    render(<Pagination currentPage={4} totalPages={4} onPageChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Previous' }).disabled).toBe(false)
    expect(screen.getByRole('button', { name: 'Next' }).disabled).toBe(true)
  })

  it('shows ellipses and a centered page window for large page counts', () => {
    render(<Pagination currentPage={5} totalPages={24} onPageChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Page 1' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 4' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 5' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 6' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Page 24' })).toBeTruthy()
    expect(screen.getAllByText('…')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(5)
  })

  it('uses a start window near the beginning and does not duplicate the last page near the end', () => {
    const { rerender } = render(
      <Pagination currentPage={2} totalPages={24} onPageChange={vi.fn()} />,
    )

    expect(screen.getAllByRole('button', { name: /^Page / }).map((button) => button.textContent))
      .toEqual(['1', '2', '3', '4', '5', '24'])

    rerender(<Pagination currentPage={22} totalPages={24} onPageChange={vi.fn()} />)
    expect(screen.getAllByRole('button', { name: /^Page / }).map((button) => button.textContent))
      .toEqual(['1', '20', '21', '22', '23', '24'])
    expect(screen.getAllByRole('button', { name: 'Page 24' })).toHaveLength(1)
  })

  it('shows all page numbers when the page count fits without ellipses', () => {
    render(<Pagination currentPage={4} totalPages={7} onPageChange={vi.fn()} />)

    expect(screen.getAllByRole('button', { name: /^Page / })).toHaveLength(7)
    expect(screen.queryByText('…')).toBeNull()
  })
})
