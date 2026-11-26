"use client";
import React from 'react';

const Pagination = ({ currentPage, totalPages, onPageChange, compact = false }) => {
  if (totalPages <= 1) return null;

  // Keep the ends and nearby pages visible without a long row of controls.
  const start = Math.max(1, Math.min(currentPage - 1, totalPages - 4));
  const end = Math.min(totalPages - 2, Math.max(currentPage + 1, 3));
  const pages = [0];
  if (start > 1) pages.push('start-gap');
  for (let page = start; page <= end; page++) pages.push(page);
  if (end < totalPages - 2) pages.push('end-gap');
  if (totalPages > 1) pages.push(totalPages - 1);

  const mobileStart = Math.max(0, Math.min(currentPage - 1, totalPages - 3));
  const mobilePages = Array.from({ length: Math.min(3, totalPages) }, (_, index) => mobileStart + index);

  const changePage = (page) => {
    if (page !== currentPage && page >= 0 && page < totalPages) onPageChange(page);
  };
  const arrow = (direction) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === 'previous' ? 'm14 6-6 6 6 6' : 'm10 6 6 6-6 6'} />
    </svg>
  );

  return (
    <div className="ltn__pagination-area text-center">
      <nav className={`ltn__pagination refined-pagination ${compact ? 'refined-pagination--compact' : ''}`} aria-label="Product pagination">
        <ul>
          <li>
            <button type="button" aria-label="Previous page" disabled={currentPage <= 0} onClick={() => changePage(currentPage - 1)}>{arrow('previous')}</button>
          </li>
          {pages.map((page) => (
            <li key={page} className="pagination-wide">
              {typeof page === 'string' ? (
                <span className="pagination-gap" aria-hidden="true">…</span>
              ) : (
                <button type="button" aria-label={`Page ${page + 1}`} aria-current={currentPage === page ? 'page' : undefined} onClick={() => changePage(page)}>{page + 1}</button>
              )}
            </li>
          ))}
          {mobilePages.map(page => (
            <li key={`mobile-${page}`} className="pagination-narrow">
              <button type="button" aria-label={`Page ${page + 1}`} aria-current={page === currentPage ? 'page' : undefined} onClick={() => changePage(page)}>{page + 1}</button>
            </li>
          ))}
          <li>
            <button type="button" aria-label="Next page" disabled={currentPage >= totalPages - 1} onClick={() => changePage(currentPage + 1)}>{arrow('next')}</button>
          </li>
        </ul>
      </nav>
    </div>
  );
};

export default Pagination;
