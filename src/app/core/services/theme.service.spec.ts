import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the system until the reader chooses', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('dark'),
      addEventListener: vi.fn(),
    }));

    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('remembers an explicit choice on the document', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
    }));

    const theme = TestBed.inject(ThemeService);
    theme.choose('dark');

    expect(theme.theme()).toBe('dark');
    expect(localStorage.getItem('devchronicle-theme')).toBe('dark');
    expect(TestBed.inject(DOCUMENT).documentElement.dataset['theme']).toBe('dark');

    theme.choose('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
