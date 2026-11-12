import { Link } from 'react-router-dom'
import { formatNumber, formatPrice } from '../utils/propertyUtils'
import PropertyImageCarousel from './PropertyImageCarousel.jsx'

function PropertyCard({ property }) {
  const location = [property.L_City, property.L_State].filter(Boolean).join(', ')
  const listingId = property.L_ListingID ?? property.id
  const address = property.L_Address || 'listed address'

  return (
    <article className="property-card">
      <div className="property-photo">
        <PropertyImageCarousel
          alt={`Home at ${address}`}
          photos={property.L_Photos}
        />
      </div>
      <div className="property-photo-overlay" aria-hidden="true">
        <span className="listing-badge">{property.L_Status || 'For sale'}</span>
      </div>

      <Link
        aria-label={`View details for ${address}`}
        className="property-card-link"
        to={`/property/${encodeURIComponent(listingId)}`}
      />
      <div className="property-details">
        <p className="property-price">{formatPrice(property.L_SystemPrice)}</p>
        <h2 className="property-address">{property.L_Address || 'Address unavailable'}</h2>
        <p className="property-location">{location || 'Location unavailable'}</p>
        <ul className="property-features" aria-label="Property features">
          <li><strong>{formatNumber(property.L_Keyword2)}</strong> beds</li>
          <li><strong>{formatNumber(property.LM_Dec_3)}</strong> baths</li>
          <li><strong>{formatNumber(property.LM_Int2_3)}</strong> sqft</li>
        </ul>
      </div>
    </article>
  )
}

export default PropertyCard
