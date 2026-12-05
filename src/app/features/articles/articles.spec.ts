import { signal } from '@angular/core';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ArticleMetadata } from '@core/models/article.model';
import { JournalError } from '@core/models/journal-error';
import { READ_RETRY } from '@core/rxjs/retry-transient';
import { JournalService } from '@core/services/journal.service';
import { OfflineSnapshotService } from '@core/services/offline-snapshot.service';

import { ArticlesComponent } from './articles';

function entry(partial: Partial<ArticleMetadata>): ArticleMetadata {
  return {
    slug: 'note',
    title: 'Note',
    author: 'Hugo Colmenares',
    summary: 'A note.',
    tags: [],
    category: 'journal',
    series: 'journal',
    publishedAt: '2026-01-02T12:00:00.000Z',
    updatedAt: '2026-01-02T12:00:00.000Z',
    status: 'published',
    readingTimeMinutes: 2,
    ...partial,
  };
}

const articles: ArticleMetadata[] = [
  entry({
    slug: 'markdown-source',
    title: 'Markdown as the source of truth',
    summary: 'Frontmatter and a parser boundary.',
    publishedAt: '2026-09-10T12:00:00.000Z',
    tags: ['markdown', 'architecture'],
  }),
  entry({
    slug: 'nestjs-layers',
    title: 'Construyendo APIs por capas: NestJS',
    summary: 'Un módulo NestJS 10 de productos en memoria.',
    publishedAt: '2026-11-04T12:00:00.000Z',
    tags: ['nestjs', 'arquitectura'],
  }),
  entry({
    slug: 'welcome',
    title: 'Welcome to DevChronicle',
    summary: 'Why the reading column is the product.',
    publishedAt: '2026-09-08T12:00:00.000Z',
    tags: ['journal'],
  }),
  entry({
    slug: 'angular-signals',
    title: 'Angular signals in practice',
    summary: 'Signal inputs keep a content site explicit.',
    publishedAt: '2026-09-12T12:00:00.000Z',
    tags: ['angular', 'architecture'],
  }),
  entry({
    slug: 'dotnet-layers',
    title: 'Construyendo APIs por capas: .NET 10',
    summary: 'Four projects, one layer boundary.',
    publishedAt: '2026-11-02T12:00:00.000Z',
    tags: ['dotnet', 'arquitectura'],
  }),
  entry({
    slug: 'spring-layers',
    title: 'Construyendo APIs por capas: Spring Boot',
    summary: 'El mismo módulo Spring Boot con capas y JDBC.',
    publishedAt: '2026-11-03T12:00:00.000Z',
    tags: ['spring', 'arquitectura'],
  }),
  entry({
    slug: 'civic-terminal',
    title: 'Civic Terminal, built for reading',
    summary: 'A light canvas and a 70-character measure.',
    publishedAt: '2026-09-11T12:00:00.000Z',
    tags: ['design', 'typography'],
  }),
  entry({
    slug: 'older-note',
    title: 'Older note',
    summary: 'An earlier entry.',
    publishedAt: '2026-09-09T12:00:00.000Z',
    tags: ['notes'],
  }),
];

function titles(fixture: { nativeElement: HTMLElement }): string[] {
  return [...fixture.nativeElement.querySelectorAll('.card__title')].map((node) =>
    (node as HTMLElement).textContent?.trim(),
  );
}

function buttonWithText(root: HTMLElement, selector: string, text: string): HTMLButtonElement {
  return [...root.querySelectorAll(selector)].find((node) =>
    (node as HTMLElement).textContent?.includes(text),
  ) as HTMLButtonElement;
}

function search(root: HTMLElement, value: string): void {
  const input = root.querySelector('input[type="search"]') as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function chooseTag(fixture: ComponentFixture<ArticlesComponent>, value: string): void {
  const combo = fixture.nativeElement.querySelector('[data-filter="tag"]') as HTMLElement;
  const input = combo.querySelector('input') as HTMLInputElement;
  input.dispatchEvent(new FocusEvent('focus'));
  fixture.detectChanges();
  const option = combo.querySelector(`[data-value="${value}"]`) as HTMLElement;
  option.dispatchEvent(new MouseEvent('mousedown'));
  fixture.detectChanges();
}

describe('ArticlesComponent', () => {
  // Por defecto no hay copia sin conexión: las pruebas de caída ven el estado de error.
  let snapshot: { list: ReturnType<typeof vi.fn>; entry: ReturnType<typeof vi.fn> };
  let watchPublished: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    snapshot = { list: vi.fn(async () => null), entry: vi.fn(async () => null) };
    watchPublished = vi.fn(() => of(articles));
    TestBed.configureTestingModule({
      imports: [ArticlesComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: READ_RETRY, useValue: { attempts: 0, baseDelayMs: 1 } },
        { provide: OfflineSnapshotService, useValue: snapshot },
        {
          provide: JournalService,
          useValue: { offline: signal(false), watchPublished },
        },
      ],
    });
  });

  it('lists the newest articles first and paginates the catalog', async () => {
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
      'Construyendo APIs por capas: .NET 10',
      'Angular signals in practice',
      'Civic Terminal, built for reading',
      'Markdown as the source of truth',
    ]);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 1–6 de 8 artículos');

    buttonWithText(fixture.nativeElement, '.pager__step', 'Siguiente').click();
    await fixture.whenStable();

    expect(titles(fixture)).toEqual(['Older note', 'Welcome to DevChronicle']);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 7–8 de 8 artículos');
  });

  it('filters dynamically by text and returns to the first page', async () => {
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    buttonWithText(fixture.nativeElement, '.pager__step', 'Siguiente').click();
    await fixture.whenStable();

    search(fixture.nativeElement, 'modulo');
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
    ]);

    search(fixture.nativeElement, 'signals');
    await fixture.whenStable();

    expect(titles(fixture)).toEqual(['Angular signals in practice']);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 1–1 de 1 artículo');
  });

  it('folds accents and case when searching tags and summaries', async () => {
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    search(fixture.nativeElement, 'MÓDULO');
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
    ]);

    search(fixture.nativeElement, 'ARQUITECTURA');
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
      'Construyendo APIs por capas: .NET 10',
    ]);
  });

  it('filters by tag, resets pagination, and clears every active filter', async () => {
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    buttonWithText(fixture.nativeElement, '.pager__step', 'Siguiente').click();
    await fixture.whenStable();

    chooseTag(fixture, 'arquitectura');
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
      'Construyendo APIs por capas: .NET 10',
      'Angular signals in practice',
      'Markdown as the source of truth',
    ]);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 1–5 de 5 artículos');

    search(fixture.nativeElement, 'nothing matches this');
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(
      'Ningún artículo coincide con estos filtros.',
    );

    buttonWithText(fixture.nativeElement, '.empty-state .btn', 'Limpiar filtros').click();
    await fixture.whenStable();

    expect(titles(fixture).length).toBe(6);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 1–6 de 8 artículos');
  });

  it('deduplicates tags shared by several entries', async () => {
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    const combo = fixture.nativeElement.querySelector('[data-filter="tag"]') as HTMLElement;
    const input = combo.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    const labels = [...combo.querySelectorAll('[role="option"]')].map((option) =>
      option.textContent?.trim(),
    );
    const unified = labels.filter((label) => label === 'arquitectura');
    const english = labels.filter((label) => label === 'architecture');

    expect(unified).toHaveLength(1);
    expect(english).toHaveLength(0);
    // «Todas las etiquetas» + 10 etiquetas normalizadas (architecture/arquitectura unidas).
    expect(labels).toHaveLength(11);
  });

  it('falls back to updatedAt when an entry has no publish date', async () => {
    watchPublished.mockReturnValue(
      of([
        entry({
          slug: 'draft-date',
          title: 'Undated note',
          publishedAt: null,
          updatedAt: '2026-11-05T12:00:00.000Z',
        }),
        entry({
          slug: 'dated-note',
          title: 'Dated note',
          publishedAt: '2026-11-04T12:00:00.000Z',
          updatedAt: '2026-11-04T12:00:00.000Z',
        }),
      ]),
    );

    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    expect(titles(fixture)).toEqual(['Undated note', 'Dated note']);
  });

  it('keeps the page window inside the catalog bounds', async () => {
    const many = Array.from({ length: 61 }, (_, index) =>
      entry({
        slug: `entry-${index}`,
        title: `Entry ${index}`,
        publishedAt: new Date(Date.UTC(2026, 0, 1, 12, 0, 0) - index * 86_400_000).toISOString(),
      }),
    );
    watchPublished.mockReturnValue(of(many));

    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();
    fixture.componentInstance.goTo(8);
    await fixture.whenStable();

    const pageButtons = [...fixture.nativeElement.querySelectorAll('.pager__page')].map((node) =>
      (node as HTMLElement).textContent?.trim(),
    );
    expect(pageButtons).toEqual(['6', '7', '8', '9', '10']);
    expect(fixture.nativeElement.textContent).toContain('Mostrando 43–48 de 61 artículos');

    fixture.componentInstance.goTo(99);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Mostrando 61–61 de 61 artículos');
  });

  it('offers a manual retry after a Firestore failure without a local fallback', async () => {
    watchPublished.mockReturnValueOnce(
      throwError(() => new JournalError('offline', 'Firestore no está disponible.')),
    );
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();

    const view = fixture.nativeElement as HTMLElement;
    expect(view.textContent).toContain('No se pudo cargar el diario.');
    expect(view.textContent).not.toContain('Older note');

    buttonWithText(view, '.empty-state .btn', 'Intentar de nuevo').click();
    await fixture.whenStable();

    expect(titles(fixture)).toEqual([
      'Construyendo APIs por capas: NestJS',
      'Construyendo APIs por capas: Spring Boot',
      'Construyendo APIs por capas: .NET 10',
      'Angular signals in practice',
      'Civic Terminal, built for reading',
      'Markdown as the source of truth',
    ]);
    expect(view.textContent).toContain('Mostrando 1–6 de 8 artículos');
  });

  it('falls back to the offline copy, labelled as possibly outdated', async () => {
    watchPublished.mockReturnValueOnce(
      throwError(() => new JournalError('offline', 'Firestore no está disponible.')),
    );
    snapshot.list.mockResolvedValueOnce({
      generatedAt: '2026-11-20T17:00:00.000Z',
      entries: articles.slice(0, 2),
    });
    const fixture = TestBed.createComponent(ArticlesComponent);
    await fixture.whenStable();
    await fixture.whenStable();

    const view = fixture.nativeElement as HTMLElement;
    expect(view.querySelector('.sticky-note')?.textContent).toContain('Puede estar desactualizada');
    expect(view.textContent).toContain('Mostrando 1–2 de 2 artículos');
    expect(view.querySelector('.empty-state[role="alert"]')).toBeNull();
  });
});
