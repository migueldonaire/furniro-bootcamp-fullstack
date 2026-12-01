// Which pages to show, with "…" in the gaps. With 13 pages:
// page 1 -> 1 2 3 4 … 12 13 | page 7 -> 1 2 … 6 7 8 … 12 13 | page 13 -> 1 2 … 10 11 12 13
export function getVisiblePages(currentPage: number, totalPages: number): (number | "…")[] {
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (page) =>
      page <= 2 || // the first 2
      page > totalPages - 2 || // the last 2
      Math.abs(page - currentPage) <= 1 || // the current one and its neighbours
      (currentPage <= 2 && page <= 4) || // at the start, show up to 4
      (currentPage >= totalPages - 1 && page >= totalPages - 3), // at the end, the last 4
  );

  return pages.flatMap((page, index) => {
    const previous = pages[index - 1];
    if (previous === undefined || page - previous === 1) return [page];
    // Only one page missing: show it (a "…" would take the same space)
    if (page - previous === 2) return [previous + 1, page];
    return ["…" as const, page];
  });
}
