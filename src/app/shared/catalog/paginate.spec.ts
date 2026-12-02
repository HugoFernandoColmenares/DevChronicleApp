import { fold, paginate, visiblePages } from './paginate';

describe('paginate', () => {
  const items = Array.from({ length: 8 }, (_, index) => index + 1);

  it('folds accents so filters can ignore case and diacritics', () => {
    expect(fold('MÓDULO')).toBe('modulo');
  });

  it('returns the requested page and clamps past the end', () => {
    expect(paginate(items, 2).pageItems).toEqual([7, 8]);
    expect(paginate(items, 2).rangeStart).toBe(7);
    expect(paginate(items, 9).currentPage).toBe(2);
    expect(paginate([], 1).rangeStart).toBe(0);
  });

  it('keeps a five-page window inside the catalog', () => {
    expect(visiblePages(8, 11)).toEqual([6, 7, 8, 9, 10]);
    expect(visiblePages(1, 3)).toEqual([1, 2, 3]);
  });
});
