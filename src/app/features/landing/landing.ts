import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, from, map, switchMap, tap } from 'rxjs';

import { ArticleMetadata } from '@core/models/article.model';
import { READ_RETRY, retryTransient } from '@core/rxjs/retry-transient';
import { JournalService } from '@core/services/journal.service';
import { OfflineSnapshotService } from '@core/services/offline-snapshot.service';
import { SeoService } from '@core/services/seo.service';
import { ArticleCardComponent } from '@shared/article-card/article-card';
import { OfflineNoticeComponent } from '@shared/offline-notice/offline-notice';
import { SkeletonLoaderComponent } from '@shared/skeleton-loader/skeleton-loader';
import { environment } from '@env';

const LATEST_COUNT = 4;

@Component({
  selector: 'dev-landing',
  imports: [ArticleCardComponent, OfflineNoticeComponent, RouterLink, SkeletonLoaderComponent],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class LandingComponent {
  private readonly journal = inject(JournalService);
  private readonly seo = inject(SeoService);
  private readonly snapshot = inject(OfflineSnapshotService);
  private readonly retryOptions = inject(READ_RETRY);
  private readonly attempt = signal(0);

  readonly siteName = environment.siteName;
  readonly portfolioUrl = 'https://freelance-portafolio-beta.vercel.app/#/projects';
  readonly blogUrl = 'https://feith-blog.vercel.app/';
  readonly loading = signal(true);
  readonly nsfwOpen = signal(false);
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

  readonly latest = computed(() => this.sortByDate(this.articles()).slice(0, LATEST_COUNT));
  readonly featured = computed(() => this.latest()[0] ?? null);
  readonly recent = computed(() => this.latest().slice(1));

  constructor() {
    this.seo.setPage({
      title: 'Notas de campo para software que funciona',
      description:
        'Libreta pública de Hugo Colmenares: ensayos y tutoriales de software, con los últimos apuntes del diario.',
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: environment.siteName,
        url: `${environment.siteUrl}/`,
        description:
          'Libreta pública de Hugo Colmenares: ensayos y tutoriales de software, con los últimos apuntes del diario.',
        inLanguage: 'es',
        publisher: { '@type': 'Organization', name: environment.siteName },
      },
    });
  }

  retry(): void {
    this.attempt.update((value) => value + 1);
  }

  private sortByDate(items: ArticleMetadata[]): ArticleMetadata[] {
    return [...items].sort(
      (a, b) => Date.parse(b.publishedAt ?? b.updatedAt) - Date.parse(a.publishedAt ?? a.updatedAt),
    );
  }
}
