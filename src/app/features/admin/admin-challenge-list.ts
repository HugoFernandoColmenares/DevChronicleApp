import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { Challenge } from '@core/models/challenge.model';
import { difficultyLabel } from '@core/models/challenge.logic';
import { ChallengeService } from '@core/services/challenge.service';
import { NotificationService } from '@core/services/notification.service';
import { CatalogSelect, CatalogSelectChange } from '@shared/catalog/filter-model';
import { fold, paginate } from '@shared/catalog/paginate';
import { uniqueSuggestions } from '@shared/catalog/suggestions';
import { CatalogToolbarComponent } from '@shared/catalog-toolbar/catalog-toolbar';
import { PaginatorComponent } from '@shared/paginator/paginator';
import { StudioBarComponent } from './studio-bar';

const PAGE_SIZE = 8;

@Component({
  selector: 'dev-admin-challenge-list',
  imports: [CatalogToolbarComponent, DatePipe, PaginatorComponent, RouterLink, StudioBarComponent],
  templateUrl: './admin-challenge-list.html',
})
export class AdminChallengeListComponent {
  private readonly challengesService = inject(ChallengeService);
  private readonly notifications = inject(NotificationService);

  readonly challenges = signal<Challenge[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly status = signal<string | null>(null);
  readonly page = signal(1);

  readonly searchSuggestions = computed(() =>
    uniqueSuggestions(
      this.challenges().map((challenge) => challenge.title),
      this.challenges().map((challenge) => challenge.language),
      this.challenges().flatMap((challenge) => challenge.tags),
    ),
  );

  readonly selects = computed<CatalogSelect[]>(() => [
    {
      id: 'status',
      label: 'Estado',
      value: this.status(),
      allLabel: 'Todos los estados',
      options: [
        { value: 'published', label: 'Publicados' },
        { value: 'draft', label: 'Borradores' },
      ],
      searchable: true,
      autocomplete: true,
    },
  ]);

  readonly filtered = computed(() => {
    const term = fold(this.search().trim());
    const status = this.status();
    return this.challenges().filter((challenge) => {
      if (status && challenge.status !== status) {
        return false;
      }
      if (!term) {
        return true;
      }
      return fold(
        [
          challenge.title,
          challenge.summary,
          challenge.language,
          challenge.articleTitle ?? '',
          ...challenge.tags,
        ].join(' '),
      ).includes(term);
    });
  });

  readonly pageWindow = computed(() => paginate(this.filtered(), this.page(), PAGE_SIZE));

  constructor() {
    this.challengesService
      .watchAll()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (challenges) => {
          this.challenges.set(challenges);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          void this.notifications.error(
            'No se pudieron cargar los desafíos',
            'Firestore no devolvió los desafíos. Confirma que esta cuenta esté en admins.',
          );
        },
      });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  onSelect(change: CatalogSelectChange): void {
    if (change.id === 'status') {
      this.status.set(change.value);
    }
    this.page.set(1);
  }

  clearFilters(): void {
    this.search.set('');
    this.status.set(null);
    this.page.set(1);
  }

  goTo(page: number): void {
    this.page.set(page);
  }

  labelFor(difficulty: string): string {
    return difficultyLabel(difficulty);
  }
}
