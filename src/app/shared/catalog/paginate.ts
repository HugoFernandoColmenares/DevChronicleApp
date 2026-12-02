export const CATALOG_PAGE_SIZE = 6;

export function fold(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function visiblePages(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: 5 }, (_, index) => start + index);
}

export interface PageWindow<T> {
  pageItems: T[];
  totalPages: number;
  currentPage: number;
  rangeStart: number;
  rangeEnd: number;
}

export function paginate<T>(
  items: readonly T[],
  page: number,
  pageSize = CATALOG_PAGE_SIZE,
): PageWindow<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    pageItems: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
    rangeStart: items.length === 0 ? 0 : start + 1,
    rangeEnd: Math.min(currentPage * pageSize, items.length),
  };
}
