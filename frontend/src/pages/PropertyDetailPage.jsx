import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPropertyDetail, fetchPropertyOpenHouses } from '../api/client.js'
import { formatNumber, formatPrice } from '../utils/propertyUtils.js'
import PropertyImageGallery from '../components/PropertyImageGallery.jsx'
import PropertyMap from '../components/PropertyMap.jsx'

function parseOpenHouse(value) {
  if (value && typeof value === 'object') return value
  if (typeof value !== 'string') return null
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function formatOpenHouseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return 'Date unavailable'
  }
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
  }).format(new Date(year, month - 1, day))
}

function formatOpenHouseTime(value) {
  if (typeof value !== 'string') return 'Time unavailable'
  const match = value.match(/(?:T|^)(\d{2}):(\d{2})/)
  if (!match) return 'Time unavailable'

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return 'Time unavailable'
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${period}`
}

function PropertyDetailPage() {
  const { id } = useParams()
  const [detailState, setDetailState] = useState(() => ({
    id,
    property: null,
    openHouses: [],
    loading: true,
    error: '',
    openHouseError: '',
  }))
  const currentState = detailState.id === id
    ? detailState
    : {
        id,
        property: null,
        openHouses: [],
        loading: true,
        error: '',
        openHouseError: '',
      }
  const { property, openHouses, loading, error, openHouseError } = currentState

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    Promise.allSettled([
      fetchPropertyDetail(id, { signal: controller.signal }),
      fetchPropertyOpenHouses(id, { signal: controller.signal }),
    ]).then(([propertyResult, openHouseResult]) => {
      if (!active) return

      let nextProperty = null
      let nextError = ''
      let nextOpenHouses = []
      let nextOpenHouseError = ''

      if (propertyResult.status === 'fulfilled') {
        nextProperty = propertyResult.value
      } else if (propertyResult.reason.name !== 'AbortError') {
        nextError = propertyResult.reason.message
      }

      if (openHouseResult.status === 'fulfilled') {
        nextOpenHouses = openHouseResult.value
      } else if (openHouseResult.reason.name !== 'AbortError') {
        nextOpenHouseError = openHouseResult.reason.message
      }

      setDetailState({
        id,
        property: nextProperty,
        openHouses: nextOpenHouses,
        loading: false,
        error: nextError,
        openHouseError: nextOpenHouseError,
      })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [id])

  if (loading) {
    return (
      <main className="listings-page">
        <p className="status-message" role="status">Loading property details…</p>
      </main>
    )
  }

  return (
    <main className="property-detail-page">
      <div className="property-detail-container">
        <Link className="detail-back-link" to="/">
          <span aria-hidden="true">←</span> Back to listings
        </Link>

        {error ? (
          <section className="error-panel" role="alert">
            <h1>We couldn’t load this property</h1>
            <p>{error}</p>
          </section>
        ) : property ? (
          <>
            <header className="detail-header">
              <div>
                <p className="detail-eyebrow">
                  {property.L_Status || 'Property listing'}
                  {property.L_Type_ ? ` · ${property.L_Type_}` : ''}
                </p>
                <h1>{property.L_Address || 'Address unavailable'}</h1>
                <p className="detail-location">
                  {[property.L_City, property.L_State, property.L_Zip].filter(Boolean).join(', ')}
                </p>
              </div>
              <p className="detail-price">{formatPrice(property.L_SystemPrice)}</p>
            </header>

            <PropertyImageGallery
              address={property.L_Address || 'Property'}
              photos={property.L_Photos}
            />

            <ul className="detail-stats" aria-label="Property statistics">
              <li><strong>{formatNumber(property.L_Keyword2)}</strong><span>Beds</span></li>
              <li><strong>{formatNumber(property.LM_Dec_3)}</strong><span>Baths</span></li>
              <li><strong>{formatNumber(property.LM_Int2_3)}</strong><span>Sq. ft.</span></li>
              <li><strong>{formatNumber(property.YearBuilt)}</strong><span>Year built</span></li>
            </ul>

            <div className="detail-content-grid">
              <div className="detail-main-column">
                <section className="detail-section">
                  <h2>About this home</h2>
                  <p className="detail-description">
                    {property.L_Remarks || 'No description is available for this property.'}
                  </p>
                </section>
                <section className="detail-section">
                  <h2>Property details</h2>
                  <dl className="property-facts">
                    <div><dt>Property type</dt><dd>{property.L_Type_ || '—'}</dd></div>
                    <div><dt>Status</dt><dd>{property.L_Status || '—'}</dd></div>
                    <div><dt>ZIP code</dt><dd>{property.L_Zip || '—'}</dd></div>
                    <div><dt>Lot size</dt><dd>{property.L_Keyword1 || '—'}</dd></div>
                    <div><dt>Garage spaces</dt><dd>{formatNumber(property.L_Keyword5)}</dd></div>
                    <div><dt>Flooring</dt><dd>{property.Flooring || '—'}</dd></div>
                    <div><dt>Subdivision</dt><dd>{property.SubdivisionName || property.LM_char10_70 || '—'}</dd></div>
                  </dl>
                </section>
                <PropertyMap
                  address={[property.L_Address, property.L_City, property.L_State]
                    .filter(Boolean)
                    .join(', ')}
                  latitude={property.LMD_MP_Latitude}
                  longitude={property.LMD_MP_Longitude}
                />
              </div>

              <aside className="detail-section open-houses-section">
                <h2>Open houses</h2>
                {openHouseError ? (
                  <p className="detail-error" role="alert">{openHouseError}</p>
                ) : (
                  <>
                    {openHouses.length === 0 && (
                      <p>No open houses scheduled</p>
                    )}
                    <ul className="open-house-list">
                      {openHouses.map((value, index) => {
                        const openHouse = parseOpenHouse(value)
                        if (!openHouse) return null
                        return (
                          <li key={openHouse.OpenHouseId || `${openHouse.OpenHouseDate}-${index}`}>
                            <strong>{formatOpenHouseDate(openHouse.OpenHouseDate)}</strong>
                            <span>
                              {formatOpenHouseTime(openHouse.OpenHouseStartTime)}
                              {' – '}
                              {formatOpenHouseTime(openHouse.OpenHouseEndTime)}
                            </span>
                            {openHouse.OpenHouseRemarks && (
                              <p>{openHouse.OpenHouseRemarks}</p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
              </aside>
            </div>
          </>
        ) : (
          <section className="error-panel" role="alert">
            <h1>Property unavailable</h1>
            <p>No property details were returned for listing ID {id}.</p>
          </section>
        )}
      </div>
    </main>
  )
}

export default PropertyDetailPage
