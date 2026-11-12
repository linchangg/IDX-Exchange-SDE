import { useState } from 'react'

const emptyFilters = {
  city: '',
  zipcode: '',
  minPrice: '',
  maxPrice: '',
  beds: '',
  baths: '',
}

function PropertyFilters({ onSearch, onClear }) {
  const [filters, setFilters] = useState(emptyFilters)

  function updateFilter(event) {
    const { name, value } = event.target
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSearch({ ...filters })
  }

  function handleClear() {
    setFilters({ ...emptyFilters })
    onClear()
  }

  return (
    <form className="property-filters" onSubmit={handleSubmit}>
      <div className="filter-fields">
        <label className="filter-field">
          <span>City</span>
          <input
            autoComplete="address-level2"
            name="city"
            onChange={updateFilter}
            placeholder="Any city"
            type="text"
            value={filters.city}
          />
        </label>

        <label className="filter-field">
          <span>ZIP code</span>
          <input
            autoComplete="postal-code"
            inputMode="numeric"
            name="zipcode"
            onChange={updateFilter}
            placeholder="Any ZIP code"
            type="text"
            value={filters.zipcode}
          />
        </label>

        <label className="filter-field">
          <span>Minimum price</span>
          <input
            min="0"
            name="minPrice"
            onChange={updateFilter}
            placeholder="No minimum"
            type="number"
            value={filters.minPrice}
          />
        </label>

        <label className="filter-field">
          <span>Maximum price</span>
          <input
            min="0"
            name="maxPrice"
            onChange={updateFilter}
            placeholder="No maximum"
            type="number"
            value={filters.maxPrice}
          />
        </label>

        <label className="filter-field">
          <span>Bedrooms</span>
          <select name="beds" onChange={updateFilter} value={filters.beds}>
            <option value="">Any</option>
            {[1, 2, 3, 4, 5].map((count) => (
              <option key={count} value={count}>
                {count}+ beds
              </option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Bathrooms</span>
          <select name="baths" onChange={updateFilter} value={filters.baths}>
            <option value="">Any</option>
            {[1, 1.5, 2, 2.5, 3, 3.5, 4].map((count) => (
              <option key={count} value={count}>
                {count}+ baths
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filter-actions">
        <button className="action-button" type="submit">
          Search
        </button>
        <button
          className="filter-clear-button"
          onClick={handleClear}
          type="button"
        >
          Clear Filters
        </button>
      </div>
    </form>
  )
}

export default PropertyFilters
