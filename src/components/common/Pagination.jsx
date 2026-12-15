/**
 * Reusable pagination bar shared across Certificate Management and directory tables.
 */
export default function Pagination({
  currentPage,
  totalItems,
  pageSize = 8,
  onPageChange
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="pagination-bar" role="navigation" aria-label="Table Pagination">
      <span className="pagination-summary">
        Showing <strong>{startIdx}</strong>&ndash;<strong>{endIdx}</strong> of{' '}
        <strong>{totalItems}</strong>
      </span>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Previous
          </button>

          {pages.map((p) => (
            <button
              key={p}
              type="button"
              className={`btn btn-sm ${p === safePage ? 'btn-primary' : 'btn-secondary'}`}
              aria-current={p === safePage ? 'page' : undefined}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
