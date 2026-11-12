function getPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', totalPages]
  }

  if (currentPage >= totalPages - 3) {
    return [1, 'ellipsis', ...Array.from({ length: 5 }, (_, index) => totalPages - 4 + index)]
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages]
}

export function Pagination({ currentPage, totalPages, onPageChange, disabled = false }) {
  const pageItems = getPageItems(currentPage, totalPages)

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        className="pagination-button pagination-direction"
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={disabled || currentPage === 1}
      >
        <span className="pagination-desktop-label">Previous</span>
        <span className="pagination-mobile-label" aria-hidden="true">←</span>
      </button>
      <div className="pagination-pages">
        {pageItems.map((item, index) =>
          item === 'ellipsis' ? (
            <span className="pagination-ellipsis" key={`ellipsis-${index}`} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              aria-current={item === currentPage ? 'page' : undefined}
              aria-label={`Page ${item}`}
              className={`pagination-button${item === currentPage ? ' is-current' : ''}`}
              disabled={disabled}
              key={item}
              onClick={() => onPageChange(item)}
              type="button"
            >
              {item}
            </button>
          ),
        )}
      </div>
      <button
        className="pagination-button pagination-direction"
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={disabled || currentPage === totalPages}
      >
        <span className="pagination-desktop-label">Next</span>
        <span className="pagination-mobile-label" aria-hidden="true">→</span>
      </button>
    </nav>
  )
}
