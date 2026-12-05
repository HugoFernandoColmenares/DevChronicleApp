import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { CatalogOption } from '@shared/catalog/filter-model';
import { fold } from '@shared/catalog/paginate';

let comboboxSeq = 0;

@Component({
  selector: 'dev-combobox',
  templateUrl: './combobox.html',
  host: {
    class: 'filter',
    '[attr.data-filter]': 'filterId()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class ComboboxComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly uid = `combo-${++comboboxSeq}`;

  readonly filterId = input.required<string>();
  readonly label = input.required<string>();
  readonly value = input<string | null>(null);
  readonly allLabel = input('Todas');
  readonly options = input<readonly CatalogOption[]>([]);
  readonly searchable = input(false);
  readonly autocomplete = input(true);
  readonly disabled = input(false);
  readonly placeholder = input('Filtrar…');

  readonly valueChange = output<string | null>();

  readonly open = signal(false);
  readonly active = signal(0);
  readonly query = signal('');
  readonly listId = `${this.uid}-list`;

  readonly selectedLabel = computed(() => {
    const current = this.value();
    if (!current) {
      return this.allLabel();
    }
    return this.options().find((option) => option.value === current)?.label ?? this.allLabel();
  });

  readonly items = computed(() => {
    const all: CatalogOption = { value: '', label: this.allLabel() };
    return [all, ...this.options()];
  });

  readonly matches = computed(() => {
    if (!this.searchable() || !this.autocomplete()) {
      return this.items();
    }
    const term = fold(this.query().trim());
    if (!term) {
      return this.items();
    }
    return this.items().filter((item) => fold(item.label).includes(term));
  });

  constructor() {
    effect(() => {
      const current = this.value();
      const label = current
        ? (this.options().find((option) => option.value === current)?.label ?? '')
        : '';
      if (!this.open()) {
        this.query.set(label);
      }
    });
  }

  onNativeChange(event: Event): void {
    const next = (event.target as HTMLSelectElement).value;
    this.valueChange.emit(next || null);
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.open.set(true);
    this.active.set(0);
  }

  onFocus(): void {
    if (this.searchable()) {
      this.query.set('');
      this.open.set(true);
      this.active.set(0);
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.searchable() || this.matches().length === 0) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.open.set(true);
      this.active.update((index) => (index + 1) % this.matches().length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.open.set(true);
      this.active.update((index) => (index - 1 + this.matches().length) % this.matches().length);
    } else if (event.key === 'Enter' && this.open()) {
      event.preventDefault();
      this.pick(this.matches()[this.active()]);
    } else if (event.key === 'Escape') {
      this.open.set(false);
      this.query.set(this.value() ? this.selectedLabel() : '');
    }
  }

  pick(option: CatalogOption, event?: Event): void {
    event?.preventDefault();
    this.valueChange.emit(option.value || null);
    this.query.set(option.value ? option.label : '');
    this.open.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
      this.query.set(this.value() ? this.selectedLabel() : '');
    }
  }
}
