import { useCallback, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { fetchProperties } from './api/client.js'
import PropertyCard from './components/PropertyCard.jsx'
import PropertyFilters from './components/PropertyFilters.jsx'
import { Pagination } from './components/Pagination.jsx'
import PropertyDetailPage from './pages/PropertyDetailPage.jsx'
import { firstPhotoUrl } from './utils/propertyUtils.js'
import './App.css'

const pageSize = 20

export function ListingsPage() {
  const [properties, setProperties] = useState([])
  const [total, setTotal] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilters, setActiveFilters] = useState({})
  const [heroSlideIndex, setHeroSlideIndex] = useState(0)
  const [slideshowPaused, setSlideshowPaused] = useState(false)
  const requestController = useRef(null)
  const requestSequence = useRef(0)

  const heroPhotos = [
    ...new Set(
      properties
        .map((property) => firstPhotoUrl(property.L_Photos))
        .filter(Boolean),
    ),
  ].slice(0, 6)

  const totalPages = Math.ceil(total / pageSize)

  const loadProperties = useCallback(async (filters, page = 1, preserveTotal = false) => {
    requestController.current?.abort()
    const controller = new AbortController()
    requestController.current = controller
    const sequence = ++requestSequence.current

    setError('')
    setLoading(true)
    setProperties([])
    if (!preserveTotal) {
      setTotal(0)
    }

    try {
      const data = await fetchProperties({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        filters,
        signal: controller.signal,
      })
      if (sequence !== requestSequence.current) return
      setProperties(data.results)
      setTotal(data.total)
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && sequence === requestSequence.current) {
        setError(requestError.message)
      }
    } finally {
      if (sequence === requestSequence.current) {
        setLoading(false)
        requestController.current = null
      }
    }
  }, [])

  useEffect(() => {
    loadProperties({})
    return () => {
      requestSequence.current += 1
      requestController.current?.abort()
    }
  }, [loadProperties])

  useEffect(() => {
    if (
      slideshowPaused ||
      heroPhotos.length < 2 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined
    }

    const intervalId = window.setInterval(() => {
      setHeroSlideIndex((index) => (index + 1) % heroPhotos.length)
    }, 6000)

    return () => window.clearInterval(intervalId)
  }, [heroPhotos.length, slideshowPaused])

  function showNextHeroPhoto() {
    setHeroSlideIndex((index) => (index + 1) % heroPhotos.length)
  }

  function searchProperties(filters) {
    setActiveFilters(filters)
    setCurrentPage(1)
    loadProperties(filters)
  }

  function clearFilters() {
    setActiveFilters({})
    setCurrentPage(1)
    loadProperties({})
  }

  function changePage(page) {
    setCurrentPage(page)
    loadProperties(activeFilters, page, true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="listings-page">
      <section className="hero" aria-label="Find your place">
        {heroPhotos.map((photo, index) => (
          <img
            key={photo}
            className={`hero-photo${index === heroSlideIndex % heroPhotos.length ? ' is-active' : ''}`}
            src={photo}
            alt=""
            aria-hidden="true"
            loading={index === 0 ? 'eager' : 'lazy'}
          />
        ))}
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-content">
          <p className="hero-eyebrow">IDX Exchange</p>
          <h1>
            Find your
            <br />
            place.
          </h1>
          <p className="hero-description">
            A home for the life you want to live.
          </p>
          <a className="hero-link" href="#listings">
            Explore homes <span aria-hidden="true">↓</span>
          </a>
        </div>
        {heroPhotos.length > 1 && (
          <div className="hero-controls" role="group" aria-label="Slideshow controls">
            <button
              className="hero-control"
              type="button"
              onClick={() => setSlideshowPaused((paused) => !paused)}
              aria-label={slideshowPaused ? 'Play slideshow' : 'Pause slideshow'}
              aria-pressed={slideshowPaused}
            >
              {slideshowPaused ? 'Play' : 'Pause'}
            </button>
            <button
              className="hero-control hero-next"
              type="button"
              onClick={showNextHeroPhoto}
              aria-label="Show next property photo"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </section>

      <section className="listings-section" id="listings" aria-label="Property listings">
        <PropertyFilters onSearch={searchProperties} onClear={clearFilters} />

        {loading && (
          <p className="status-message" role="status" aria-live="polite">
            Loading properties…
          </p>
        )}

        {!loading && error && properties.length === 0 && (
          <section className="error-panel" role="alert">
            <h2>We couldn’t load properties</h2>
            <p>{error}</p>
            <button
              className="action-button"
              type="button"
              onClick={() => loadProperties(activeFilters, currentPage, true)}
            >
              Try again
            </button>
          </section>
        )}

        {!loading && !error && properties.length === 0 && (
          <div className="empty-results">
            <p>
              {Object.values(activeFilters).some((value) => String(value).trim())
                ? 'No properties match those filters. Try changing your search or clearing the filters.'
                : 'No properties are available right now.'}
            </p>
            {Object.values(activeFilters).some((value) => String(value).trim()) && (
              <button className="filter-clear-button" onClick={clearFilters} type="button">
                Clear Filters
              </button>
            )}
          </div>
        )}

        {properties.length > 0 && (
          <>
            <p className="property-count" aria-live="polite">
              Showing {(currentPage - 1) * pageSize + 1}-
              {(currentPage - 1) * pageSize + properties.length} of {total.toLocaleString()} properties
            </p>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
            <section className="property-grid" aria-label="Property listings">
              {properties.map((property) => (
                <PropertyCard
                  key={property.L_ListingID ?? property.id}
                  property={property}
                />
              ))}
            </section>
          </>
        )}
        {!error && totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            disabled={loading}
            onPageChange={changePage}
            totalPages={totalPages}
          />
        )}
      </section>
    </main>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<ListingsPage />} />
      <Route path="/property/:id" element={<PropertyDetailPage />} />
      <Route path="*" element={<p className="status-message">Page not found.</p>} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
