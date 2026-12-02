import { getVisiblePages } from "./getVisiblePages";
import styles from "./Pagination.module.css";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  // Optional: the text of the buttons (the shop shows "Anterior" and "Siguiente")
  previousLabel?: string;
  nextLabel?: string;
  // Optional: an extra CSS class from the app, for example to add a margin
  className?: string;
};

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  previousLabel = "«",
  nextLabel = "»",
  className = "",
}: Readonly<PaginationProps>) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = getVisiblePages(currentPage, totalPages);

  return (
    <nav className={`${styles.pagination} ${className}`} aria-label="Paginación">
      {/* "Anterior" only from page 2 on, like the design */}
      {currentPage > 1 && (
        <button
          type="button"
          className={styles.btn}
          aria-label="Página anterior"
          onClick={() => onPageChange(currentPage - 1)}
        >
          {previousLabel}
        </button>
      )}

      {pages.map((page, index) => {
        // "…" is only text: it can't be clicked. Its key is the page before it (never repeated)
        if (page === "…") {
          const pageBefore = pages[index - 1];
          return (
            <span key={`dots-after-${pageBefore}`} className={styles.dots} aria-hidden="true">
              …
            </span>
          );
        }

        const isActive = page === currentPage;

        return (
          <button
            key={page}
            type="button"
            className={`${styles.btn} ${isActive ? styles.btnActive : ""}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        );
      })}

      {/* "Siguiente" only until the last page */}
      {currentPage < totalPages && (
        <button
          type="button"
          className={styles.btn}
          aria-label="Página siguiente"
          onClick={() => onPageChange(currentPage + 1)}
        >
          {nextLabel}
        </button>
      )}
    </nav>
  );
}
