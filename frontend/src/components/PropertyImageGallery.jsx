import { useEffect, useState } from 'react'
import { photoUrls } from '../utils/propertyUtils.js'

function PropertyImageGallery({ photos: photoData, address = 'Property' }) {
  const photos = photoUrls(photoData)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [failedPhotos, setFailedPhotos] = useState(() => new Set())

  function showPhoto(direction) {
    setCurrentIndex((index) => (index + direction + photos.length) % photos.length)
  }

  function closeLightbox() {
    setLightboxOpen(false)
  }

  useEffect(() => {
    if (!lightboxOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closeLightbox()
      } else if (event.key === 'ArrowRight' && photos.length > 1) {
        event.preventDefault()
        setCurrentIndex((index) => (index + 1) % photos.length)
      } else if (event.key === 'ArrowLeft' && photos.length > 1) {
        event.preventDefault()
        setCurrentIndex((index) => (index - 1 + photos.length) % photos.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxOpen, photos.length])

  function markPhotoFailed(url) {
    setFailedPhotos((currentFailedPhotos) => new Set(currentFailedPhotos).add(url))
  }

  function renderPhoto(index, className = '') {
    const url = photos[index]
    if (!url || failedPhotos.has(url)) {
      return (
        <div className={`gallery-placeholder ${className}`}>
          <span aria-hidden="true">⌂</span>
          <span>Photo unavailable</span>
        </div>
      )
    }

    return (
      <img
        alt={`${address}, photo ${index + 1} of ${photos.length}`}
        className={className}
        onError={() => markPhotoFailed(url)}
        src={url}
      />
    )
  }

  if (photos.length === 0) {
    return (
      <div className="detail-gallery-empty">
        <span aria-hidden="true">⌂</span>
        <span>No property photos available</span>
      </div>
    )
  }

  return (
    <section className="property-gallery" aria-label="Property photo gallery">
      <div className="gallery-main-frame">
        <button
          aria-label="Open photo in full-screen lightbox"
          className="gallery-main-trigger"
          onClick={() => setLightboxOpen(true)}
          type="button"
        >
          {renderPhoto(currentIndex, 'gallery-main-image')}
        </button>
        {photos.length > 1 && (
          <>
            <button
              aria-label="Previous photo"
              className="gallery-arrow gallery-previous"
              onClick={() => showPhoto(-1)}
              type="button"
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              aria-label="Next photo"
              className="gallery-arrow gallery-next"
              onClick={() => showPhoto(1)}
              type="button"
            >
              <span aria-hidden="true">→</span>
            </button>
          </>
        )}
        <span className="gallery-count" aria-live="polite">
          {currentIndex + 1} / {photos.length}
        </span>
      </div>

      {photos.length > 1 && (
        <div className="gallery-thumbnails" aria-label="Choose a photo">
          {photos.map((photo, index) => (
            <button
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === currentIndex}
              className={`gallery-thumbnail${index === currentIndex ? ' is-selected' : ''}`}
              key={photo}
              onClick={() => setCurrentIndex(index)}
              type="button"
            >
              {failedPhotos.has(photo) ? (
                <span aria-hidden="true">⌂</span>
              ) : (
                <img
                  alt=""
                  loading="lazy"
                  onError={() => markPhotoFailed(photo)}
                  src={photo}
                />
              )}
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          aria-label="Property photo lightbox"
          aria-modal="true"
          className="gallery-lightbox"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeLightbox()
          }}
          role="dialog"
          tabIndex={-1}
        >
          <button
            aria-label="Close lightbox"
            className="lightbox-close"
            onClick={closeLightbox}
            type="button"
          >
            ×
          </button>
          {photos.length > 1 && (
            <button
              aria-label="Previous photo"
              className="lightbox-arrow lightbox-previous"
              onClick={() => showPhoto(-1)}
              type="button"
            >
              <span aria-hidden="true">←</span>
            </button>
          )}
          {renderPhoto(currentIndex, 'lightbox-image')}
          {photos.length > 1 && (
            <button
              aria-label="Next photo"
              className="lightbox-arrow lightbox-next"
              onClick={() => showPhoto(1)}
              type="button"
            >
              <span aria-hidden="true">→</span>
            </button>
          )}
          <span className="lightbox-count" aria-live="polite">
            {currentIndex + 1} / {photos.length}
          </span>
        </div>
      )}
    </section>
  )
}

export default PropertyImageGallery
