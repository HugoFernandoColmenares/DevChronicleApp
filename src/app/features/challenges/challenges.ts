import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { Challenge } from '@core/models/challenge.model';
import { difficultyLabel } from '@core/models/challenge.logic';
import { normalizeTag, normalizeTags } from '@core/models/tag-normalize';
import { JournalError } from '@core/models/journal-error';
import { ChallengeService } from '@core/services/challenge.service';
import { SeoService } from '@core/services/seo.service';
import { markerTone } from '@shared/catalog/marker-tone';
import { CatalogSelect, CatalogSelectChange } from '@shared/catalog/filter-model';
import { fold, paginate } from '@shared/catalog/paginate';
import { uniqueSuggestions } from '@shared/catalog/suggestions';
import { CatalogToolbarComponent } from '@shared/catalog-toolbar/catalog-toolbar';
import { PaginatorComponent } from '@shared/paginator/paginator';
import { SkeletonLoaderComponent } from '@shared/skeleton-loader/skeleton-loader';
import { environment } from '@env';

import { fallbackChallenges } from './challenges.fallback';

type ChallengeState =
  | { status: 'loading'; items: Challenge[] }
  | { status: 'ready'; items: Challenge[]; fallback?: boolean }
  | { status: 'error'; items: Challenge[] };

@Component({
  selector: 'dev-challenges',
  imports: [CatalogToolbarComponent, PaginatorComponent, RouterLink, SkeletonLoaderComponent],
  templateUrl: './challenges.html',
  styleUrl: './challenges.css',
})
export class ChallengesComponent {
  private readonly service = inject(ChallengeService);
  private readonly seo = inject(SeoService);
  private readonly attempt = signal(0);

  readonly offline = this.service.offline;
  readonly toneFor = markerTone;
  readonly search = signal('');
  readonly difficulty = signal<string | null>(null);
  readonly language = signal<string | null>(null);
  readonly selectedTag = signal<string | null>(null);
  readonly page = signal(1);
  readonly state = toSignal(
    toObservable(this.attempt).pipe(
      switchMap(() =>
        this.service.watchPublished().pipe(
          map((items): ChallengeState => ({ status: 'ready', items })),
          catchError((error: unknown) => {
            if (error instanceof JournalError && error.code === 'offline') {
              return of<ChallengeState>({
                status: 'ready',
                items: fallbackChallenges(),
                fallback: true,
              });
            }
            return of<ChallengeState>({ status: 'error', items: [] });
          }),
          startWith<ChallengeState>({ status: 'loading', items: [] }),
        ),
      ),
    ),
    { initialValue: { status: 'loading', items: [] } as ChallengeState },
  );

  readonly usingFallback = computed(() => {
    const state = this.state();
    return state.status === 'ready' && state.fallback === true;
  });

  readonly languages = computed(() => {
    const values = new Set<string>();
    for (const item of this.state().items) {
      if (item.language) {
        values.add(item.language);
      }
    }
    return [...values].sort((a, b) => a.localeCompare(b, 'es'));
  });

  readonly tags = computed(() => {
    const all: string[] = [];
    for (const item of this.state().items) {
      all.push(...item.tags);
    }
    return normalizeTags(all);
  });

  readonly searchSuggestions = computed(() =>
    uniqueSuggestions(
      this.state().items.map((item) => item.title),
      this.languages(),
      this.tags(),
    ),
  );

  readonly selects = computed<CatalogSelect[]>(() => [
    {
      id: 'difficulty',
      label: 'Dificultad',
      value: this.difficulty(),
      allLabel: 'Todas las dificultades',
      options: [
        { value: 'warmup', label: 'Calentamiento' },
        { value: 'practice', label: 'Práctica' },
        { value: 'stretch', label: 'Reto' },
      ],
      searchable: true,
      autocomplete: true,
    },
    {
      id: 'language',
      label: 'Lenguaje',
      value: this.language(),
      allLabel: 'Todos los lenguajes',
      options: this.languages().map((language) => ({ value: language, label: language })),
      searchable: true,
      autocomplete: true,
    },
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

  readonly filtered = computed(() => {
    const term = fold(this.search().trim());
    const difficulty = this.difficulty();
    const language = this.language();
    const tag = this.selectedTag();
    return this.state().items.filter((item) => {
      if (difficulty && item.difficulty !== difficulty) {
        return false;
      }
      if (language && item.language !== language) {
        return false;
      }
      if (tag && !item.tags.some((itemTag) => normalizeTag(itemTag) === tag)) {
        return false;
      }
      if (!term) {
        return true;
      }
      return fold(
        [item.title, item.summary, item.language, item.articleTitle ?? '', ...item.tags].join(' '),
      ).includes(term);
    });
  });

  readonly pageWindow = computed(() => paginate(this.filtered(), this.page()));

  constructor() {
    this.seo.setPage({
      title: 'Desafíos',
      description:
        'Ejercicios cortos de programación con enunciado, pista y una posible solución. Practica sin salir de DevChronicle.',
      path: '/challenges',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Desafíos',
        url: `${environment.siteUrl}/challenges`,
        description:
          'Ejercicios cortos de programación con enunciado, pista y una posible solución.',
        isPartOf: {
          '@type': 'WebSite',
          name: environment.siteName,
          url: `${environment.siteUrl}/`,
        },
      },
    });
  }

  retry(): void {
    this.attempt.update((value) => value + 1);
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  onSelect(change: CatalogSelectChange): void {
    if (change.id === 'difficulty') {
      this.difficulty.set(change.value);
    }
    if (change.id === 'language') {
      this.language.set(change.value);
    }
    if (change.id === 'tag') {
      this.selectedTag.set(change.value);
    }
    this.page.set(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.difficulty.set(null);
    this.language.set(null);
    this.selectedTag.set(null);
    this.page.set(1);
  }

  goTo(page: number): void {
    this.page.set(page);
  }

  labelFor(difficulty: string): string {
    return difficultyLabel(difficulty);
  }
}
