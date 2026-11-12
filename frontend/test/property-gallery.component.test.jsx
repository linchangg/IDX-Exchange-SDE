import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import PropertyImageGallery from '../src/components/PropertyImageGallery.jsx'

afterEach(cleanup)

const photos = JSON.stringify([
  'https://images.example/one.jpg',
  'https://images.example/two.jpg',
  'https://images.example/three.jpg',
])

describe('PropertyImageGallery', () => {
  it('updates the main image when a thumbnail is selected', async () => {
    const user = userEvent.setup()
    render(<PropertyImageGallery address="123 Example Street" photos={photos} />)

    expect(screen.getByRole('img', { name: /photo 1 of 3/i }).getAttribute('src'))
      .toBe('https://images.example/one.jpg')

    await user.click(screen.getByRole('button', { name: 'Show photo 3' }))

    expect(screen.getByRole('img', { name: /photo 3 of 3/i }).getAttribute('src'))
      .toBe('https://images.example/three.jpg')
    expect(screen.getByRole('button', { name: 'Show photo 3' }).getAttribute('aria-pressed'))
      .toBe('true')
  })

  it('opens the lightbox, cycles with arrow keys, and closes with Escape', async () => {
    const user = userEvent.setup()
    render(<PropertyImageGallery address="123 Example Street" photos={photos} />)

    await user.click(screen.getByRole('button', { name: 'Open photo in full-screen lightbox' }))
    expect(screen.getByRole('dialog', { name: 'Property photo lightbox' })).toBeTruthy()
    expect(screen.getByRole('dialog').querySelector('img').getAttribute('src'))
      .toBe('https://images.example/one.jpg')

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByRole('dialog').querySelector('img').getAttribute('src'))
      .toBe('https://images.example/two.jpg')

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(screen.getByRole('dialog').querySelector('img').getAttribute('src'))
      .toBe('https://images.example/one.jpg')

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Property photo lightbox' })).toBeNull()
  })

  it('closes the lightbox when clicking outside the image', async () => {
    const user = userEvent.setup()
    render(<PropertyImageGallery photos={photos} />)
    await user.click(screen.getByRole('button', { name: 'Open photo in full-screen lightbox' }))
    fireEvent.click(screen.getByRole('dialog', { name: 'Property photo lightbox' }))
    expect(screen.queryByRole('dialog', { name: 'Property photo lightbox' })).toBeNull()
  })
})
