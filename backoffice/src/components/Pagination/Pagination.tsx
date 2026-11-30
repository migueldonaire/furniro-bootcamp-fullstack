import { Fragment } from "react";
import styles from "./Pagination.module.css";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export function Pagination({ currentPage, totalPages, onPageChange }: Readonly<PaginationProps>) {
  if (totalPages <= 1) {
    return null;
  }

  // First, last, current and its neighbours
  const pages =
    totalPages <= 7
      ? Array.from({ length: totalPages }, (_, index) => index + 1)
      : [...new Set([1, currentPage - 1, currentPage, currentPage + 1, totalPages])]
          .filter((page) => page >= 1 && page <= totalPages)
          .sort((a, b) => a - b);

  return (
    <nav className={styles.pagination} aria-label="Paginación">
      {/* "Anterior" only from page 2 on, like the design */}
      {currentPage > 1 && (
        <button type="button" className={styles.btn} onClick={() => onPageChange(currentPage - 1)}>
          ← Anterior
        </button>
      )}

      {pages.map((page, index) => {
        const previousPage = pages[index - 1];
        const hasGap = previousPage !== undefined && page - previousPage > 1;
        const isActive = page === currentPage;

        return (
          <Fragment key={page}>
            {hasGap && <span aria-hidden="true">…</span>}

            <button
              type="button"
              className={`${styles.btn} ${isActive ? styles.btnActive : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          </Fragment>
        );
      })}

      {/* "Siguiente" only until the last page */}
      {currentPage < totalPages && (
        <button type="button" className={styles.btn} onClick={() => onPageChange(currentPage + 1)}>
          Siguiente →
        </button>
      )}
    </nav>
  );
}
