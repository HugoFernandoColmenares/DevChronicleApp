import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, from, map, switchMap, tap } from 'rxjs';

import { ArticleMetadata } from '@core/models/article.model';
import { normalizeTag, normalizeTags } from '@core/models/tag-normalize';
import { READ_RETRY, retryTransient } from '@core/rxjs/retry-transient';
import { JournalService } from '@core/services/journal.service';
import { OfflineSnapshotService } from '@core/services/offline-snapshot.service';
import { SeoService } from '@core/services/seo.service';
import { ArticleCardComponent } from '@shared/article-card/article-card';
import { CatalogSelect, CatalogSelectChange } from '@shared/catalog/filter-model';
import { fold, paginate } from '@shared/catalog/paginate';
import { uniqueSuggestions } from '@shared/catalog/suggestions';
import { CatalogToolbarComponent } from '@shared/catalog-toolbar/catalog-toolbar';
import { OfflineNoticeComponent } from '@shared/offline-notice/offline-notice';
import { PaginatorComponent } from '@shared/paginator/paginator';
import { SkeletonLoaderComponent } from '@shared/skeleton-loader/skeleton-loader';
import { environment } from '@env';

@Component({
  selector: 'dev-articles',
  imports: [
    ArticleCardComponent,
    CatalogToolbarComponent,
    OfflineNoticeComponent,
    PaginatorComponent,
    RouterLink,
    SkeletonLoaderComponent,
  ],
  templateUrl: './articles.html',
  styleUrl: './articles.css',
})
export class ArticlesComponent {
  private readonly journal = inject(JournalService);
  private readonly seo = inject(SeoService);
  private readonly snapshot = inject(OfflineSnapshotService);
  private readonly retryOptions = inject(READ_RETRY);
  private readonly attempt = signal(0);

  readonly search = signal('');
  readonly selectedTag = signal<string | null>(null);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly offline = this.journal.offline;
  /** Fecha de la copia estática en uso; null cuando los datos vienen de Firestore o de su caché. */
  readonly copyGeneratedAt = signal<string | null>(null);

  readonly articles = toSignal(
    toObservable(this.attempt).pipe(
      tap(() => {
        this.loading.set(true);
        this.failed.set(false);
        this.copyGeneratedAt.set(null);
      }),
      switchMap(() =>
        this.journal.watchPublished().pipe(
          retryTransient(this.retryOptions),
          tap(() => {
            this.loading.set(false);
            this.failed.set(false);
            this.copyGeneratedAt.set(null);
          }),
          catchError(() =>
            // Firestore no respondió: se intenta la copia sin conexión, siempre señalada como tal.
            from(this.snapshot.list()).pipe(
              map((copy) => {
                this.loading.set(false);
                this.failed.set(true);
                this.copyGeneratedAt.set(copy?.generatedAt ?? null);
                return copy?.entries ?? ([] as ArticleMetadata[]);
              }),
            ),
          ),
        ),
      ),
    ),
    { initialValue: [] as ArticleMetadata[] },
  );

  /** Hay una caída: la lectura falló o el navegador perdió la conexión. */
  readonly outage = computed(() => this.failed() || this.offline());

  readonly tags = computed(() => {
    const all: string[] = [];
    for (const article of this.articles()) {
      all.push(...article.tags);
    }
    return normalizeTags(all);
  });

  readonly filtered = computed(() => {
    const term = fold(this.search().trim());
    const tag = this.selectedTag();

    return this.sortByDate(this.articles())
      .filter((article) => !tag || article.tags.some((item) => normalizeTag(item) === tag))
      .filter((article) => !term || this.searchText(article).includes(term));
  });

  readonly searchSuggestions = computed(() =>
    uniqueSuggestions(
      this.articles().map((article) => article.title),
      this.articles().map((article) => article.author),
      this.tags(),
    ),
  );

  readonly tagSelects = computed<CatalogSelect[]>(() => [
    {
      id: 'tag',
      label: 'Etiqueta',
      value: this.selectedTag(),
      allLabel: 'Todas las etiquetas',
      options: this.tags().map((tag) => ({ value: tag, label: tag })),
      searchable: true,
      autocomplete: true,
    },
  ]);

  readonly pageWindow = computed(() => paginate(this.filtered(), this.page()));
  readonly totalPages = computed(() => this.pageWindow().totalPages);
  readonly currentPage = computed(() => this.pageWindow().currentPage);
  readonly pageItems = computed(() => this.pageWindow().pageItems);
  readonly rangeStart = computed(() => this.pageWindow().rangeStart);
  readonly rangeEnd = computed(() => this.pageWindow().rangeEnd);

  constructor() {
    this.seo.setPage({
      title: 'Artículos',
      description:
        'Todas las entradas de DevChronicle, de la más reciente a la más antigua. Busca por título, resumen, autor o serie, y reduce el archivo con una etiqueta.',
      path: '/articles',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Artículos',
        url: `${environment.siteUrl}/articles`,
        description:
          'Todas las entradas de DevChronicle, de la más reciente a la más antigua. Busca por título, resumen, autor o serie, y reduce el archivo con una etiqueta.',
        isPartOf: {
          '@type': 'WebSite',
          name: environment.siteName,
          url: `${environment.siteUrl}/`,
        },
      },
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  onSelect(change: CatalogSelectChange): void {
    if (change.id === 'tag') {
      this.selectedTag.set(change.value);
    }
    this.page.set(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.selectedTag.set(null);
    this.page.set(1);
  }

  retry(): void {
    this.attempt.update((value) => value + 1);
  }

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  private searchText(article: ArticleMetadata): string {
    return fold(
      [
        article.title,
        article.summary,
        article.author,
        article.category,
        article.series,
        ...article.tags,
      ].join(' '),
    );
  }

  private sortByDate(items: ArticleMetadata[]): ArticleMetadata[] {
    return [...items].sort(
      (a, b) => Date.parse(b.publishedAt ?? b.updatedAt) - Date.parse(a.publishedAt ?? a.updatedAt),
    );
  }
}
