function PropertyMap({ latitude, longitude, address }) {
  const googleMapsApiKey = import.meta.env.REACT_APP_GOOGLE_MAPS_API_KEY?.trim()
  const lat = Number(latitude)
  const lng = Number(longitude)
  const hasCoordinates =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    String(latitude).trim() !== '' &&
    String(longitude).trim() !== '' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180

  if (!hasCoordinates) return null

  const coordinates = `${lat},${lng}`
  const directionsUrl = new URL('https://www.google.com/maps/dir/')
  directionsUrl.searchParams.set('api', '1')
  directionsUrl.searchParams.set('destination', coordinates)

  const embedUrl = new URL('https://www.google.com/maps/embed/v1/place')
  embedUrl.searchParams.set('q', coordinates)
  embedUrl.searchParams.set('zoom', '15')
  if (googleMapsApiKey) embedUrl.searchParams.set('key', googleMapsApiKey)

  return (
    <section className="detail-section property-map-section" aria-labelledby="map-title">
      <div className="map-heading">
        <div>
          <h2 id="map-title">Location</h2>
          {address && <p>{address}</p>}
        </div>
        <a
          className="directions-link"
          href={directionsUrl.href}
          rel="noreferrer"
          target="_blank"
        >
          Get directions
        </a>
      </div>
      {googleMapsApiKey ? (
        <iframe
          allowFullScreen
          className="property-map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={embedUrl.href}
          title={`Map showing ${address || 'property location'}`}
        />
      ) : (
        <p className="map-configuration-message" role="status">
          Add REACT_APP_GOOGLE_MAPS_API_KEY to frontend/.env and restart the Vite server to display the map.
        </p>
      )}
    </section>
  )
}

export default PropertyMap
