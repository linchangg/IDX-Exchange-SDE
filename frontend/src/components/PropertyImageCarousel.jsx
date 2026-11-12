import { useState } from 'react'
import { photoUrls } from '../utils/propertyUtils.js'

function PropertyImageCarousel({ photos: photoData, alt = 'Property photo' }) {
  const photos = photoUrls(photoData)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [failedPhotos, setFailedPhotos] = useState(() => new Set())

  function showPhoto(event, direction) {
    event.preventDefault()
    event.stopPropagation()
    setCurrentIndex((index) => (index + direction + photos.length) % photos.length)
  }

  function handleImageError(url) {
    setFailedPhotos((currentFailedPhotos) => new Set(currentFailedPhotos).add(url))
  }

  return (
    <div className="property-image-carousel" aria-label="Property photos">
      {photos.length > 0 && !failedPhotos.has(photos[currentIndex]) ? (
        <img
          alt={`${alt}, photo ${currentIndex + 1} of ${photos.length}`}
          className="carousel-image"
          loading="lazy"
          onError={() => handleImageError(photos[currentIndex])}
          src={photos[currentIndex]}
        />
      ) : (
        <div className="photo-placeholder" aria-label="No property photo available">
          <span aria-hidden="true">⌂</span>
          <span>No photo available</span>
        </div>
      )}

      {photos.length > 1 && (
        <>
          <button
            aria-label="Previous photo"
            className="carousel-arrow carousel-previous"
            onClick={(event) => showPhoto(event, -1)}
            type="button"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            aria-label="Next photo"
            className="carousel-arrow carousel-next"
            onClick={(event) => showPhoto(event, 1)}
            type="button"
          >
            <span aria-hidden="true">→</span>
          </button>
          <span className="carousel-counter" aria-live="polite">
            {currentIndex + 1} / {photos.length}
          </span>
        </>
      )}
    </div>
  )
}

export default PropertyImageCarousel
