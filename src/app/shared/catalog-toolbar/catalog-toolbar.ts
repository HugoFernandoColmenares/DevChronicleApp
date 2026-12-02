import { Component, input, output } from '@angular/core';

export interface CatalogOption {
  value: string;
  label: string;
}

export interface CatalogSelect {
  id: string;
  label: string;
  value: string | null;
  allLabel: string;
  options: readonly CatalogOption[];
}

export interface CatalogSelectChange {
  id: string;
  value: string | null;
}

@Component({
  selector: 'dev-catalog-toolbar',
  templateUrl: './catalog-toolbar.html',
  styleUrl: './catalog-toolbar.css',
})
export class CatalogToolbarComponent {
  readonly search = input('');
  readonly searchLabel = input('Buscar');
  readonly searchPlaceholder = input('Buscar…');
  readonly selects = input<readonly CatalogSelect[]>([]);
  readonly searchChange = output<string>();
  readonly selectChange = output<CatalogSelectChange>();

  onSearch(event: Event): void {
    this.searchChange.emit((event.target as HTMLInputElement).value);
  }

  onSelect(id: string, event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectChange.emit({ id, value: value || null });
  }
}
