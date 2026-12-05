import { Component, input, output } from '@angular/core';

import { CatalogSelect, CatalogSelectChange } from '@shared/catalog/filter-model';
import { ComboboxComponent } from '@shared/combobox/combobox';
import { SearchFieldComponent } from '@shared/search-field/search-field';

export type {
  CatalogOption,
  CatalogSelect,
  CatalogSelectChange,
} from '@shared/catalog/filter-model';

@Component({
  selector: 'dev-catalog-toolbar',
  imports: [ComboboxComponent, SearchFieldComponent],
  templateUrl: './catalog-toolbar.html',
  styleUrl: './catalog-toolbar.css',
})
export class CatalogToolbarComponent {
  readonly search = input('');
  readonly searchLabel = input('Buscar');
  readonly searchPlaceholder = input('Buscar…');
  readonly searchEnabled = input(true);
  readonly searchAutocomplete = input(true);
  readonly searchSuggestions = input<readonly string[]>([]);
  readonly searchDisabled = input(false);
  readonly selects = input<readonly CatalogSelect[]>([]);
  readonly searchChange = output<string>();
  readonly selectChange = output<CatalogSelectChange>();

  onSearch(value: string): void {
    this.searchChange.emit(value);
  }

  onSelect(id: string, value: string | null): void {
    this.selectChange.emit({ id, value });
  }
}
