import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';

import { fold } from '@shared/catalog/paginate';

let searchFieldSeq = 0;

@Component({
  selector: 'dev-search-field',
  templateUrl: './search-field.html',
  host: {
    class: 'filter',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class SearchFieldComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly uid = `search-${++searchFieldSeq}`;

  readonly value = input('');
  readonly label = input('Buscar');
  readonly placeholder = input('Buscar…');
  readonly autocomplete = input(true);
  readonly suggestions = input<readonly string[]>([]);
  readonly disabled = input(false);

  readonly valueChange = output<string>();

  readonly open = signal(false);
  readonly active = signal(0);
  readonly listId = `${this.uid}-list`;

  readonly matches = computed(() => {
    if (!this.autocomplete()) {
      return [];
    }
    const term = fold(this.value().trim());
    const items = this.suggestions().filter((item) => item.trim().length > 0);
    const filtered = term ? items.filter((item) => fold(item).includes(term)) : items;
    return filtered.slice(0, 8);
  });

  onInput(event: Event): void {
    const next = (event.target as HTMLInputElement).value;
    this.valueChange.emit(next);
    this.open.set(this.autocomplete());
    this.active.set(0);
  }

  onFocus(): void {
    if (this.autocomplete() && this.matches().length > 0) {
      this.open.set(true);
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (!this.autocomplete() || this.matches().length === 0) {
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
    }
  }

  pick(item: string, event?: Event): void {
    event?.preventDefault();
    this.valueChange.emit(item);
    this.open.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
