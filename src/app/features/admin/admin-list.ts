import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ArticleMetadata } from '@core/models/article.model';
import { ChallengeService } from '@core/services/challenge.service';
import { JournalService } from '@core/services/journal.service';
import { NotificationService } from '@core/services/notification.service';
import { CatalogSelect, CatalogSelectChange } from '@shared/catalog/filter-model';
import { fold, paginate } from '@shared/catalog/paginate';
import { uniqueSuggestions } from '@shared/catalog/suggestions';
import { CatalogToolbarComponent } from '@shared/catalog-toolbar/catalog-toolbar';
import { PaginatorComponent } from '@shared/paginator/paginator';
import { StudioBarComponent } from './studio-bar';

const PAGE_SIZE = 8;

@Component({
  selector: 'dev-admin-list',
  imports: [CatalogToolbarComponent, DatePipe, PaginatorComponent, RouterLink, StudioBarComponent],
  templateUrl: './admin-list.html',
})
export class AdminListComponent {
  private readonly journal = inject(JournalService);
  private readonly challenges = inject(ChallengeService);
  private readonly notifications = inject(NotificationService);

  readonly entries = signal<ArticleMetadata[]>([]);
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly search = signal('');
  readonly status = signal<string | null>(null);
  readonly page = signal(1);

  readonly searchSuggestions = computed(() =>
    uniqueSuggestions(
      this.entries().map((entry) => entry.title),
      this.entries().map((entry) => entry.author),
      this.entries().flatMap((entry) => entry.tags),
    ),
  );

  readonly selects = computed<CatalogSelect[]>(() => [
    {
      id: 'status',
      label: 'Estado',
      value: this.status(),
      allLabel: 'Todos los estados',
      options: [
        { value: 'published', label: 'Publicadas' },
        { value: 'draft', label: 'Borradores' },
      ],
      searchable: true,
      autocomplete: true,
    },
  ]);

  readonly filtered = computed(() => {
    const term = fold(this.search().trim());
    const status = this.status();
    return this.entries().filter((entry) => {
      if (status && entry.status !== status) {
        return false;
      }
      if (!term) {
        return true;
      }
      return fold(
        [entry.title, entry.category, entry.series, entry.author, ...entry.tags].join(' '),
      ).includes(term);
    });
  });

  readonly pageWindow = computed(() => paginate(this.filtered(), this.page(), PAGE_SIZE));

  constructor() {
    this.journal
      .watchAll()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (entries) => {
          this.entries.set(entries);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          void this.notifications.error(
            'No se pudo cargar el Estudio',
            'Firestore no devolvió las entradas. Confirma que esta cuenta esté en admins.',
          );
        },
      });
  }

  async exportBackup(): Promise<void> {
    this.exporting.set(true);
    try {
      const pack = await this.journal.exportAll();
      const challenges = await this.challenges.exportAll();
      const stamp = new Date().toISOString().slice(0, 10);
      const payload = {
        exportedAt: new Date().toISOString(),
        site: 'DevChronicle',
        entries: pack,
        challenges,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `devchronicle-export-${stamp}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      void this.notifications.toast(
        `Exportadas ${pack.length} ${pack.length === 1 ? 'entrada' : 'entradas'} y ${challenges.length} ${challenges.length === 1 ? 'desafío' : 'desafíos'}`,
      );
    } catch {
      void this.notifications.error(
        'No se pudo exportar',
        'Firestore no devolvió una copia completa. Vuelve a intentarlo con conexión.',
      );
    } finally {
      this.exporting.set(false);
    }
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
}
