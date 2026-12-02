import { Component, computed, input, output } from '@angular/core';

import { visiblePages } from '@shared/catalog/paginate';

@Component({
  selector: 'dev-paginator',
  templateUrl: './paginator.html',
  styleUrl: './paginator.css',
})
export class PaginatorComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly label = input('Páginas');
  readonly pageChange = output<number>();

  readonly pages = computed(() => visiblePages(this.page(), this.totalPages()));

  go(next: number): void {
    const page = Math.min(Math.max(1, next), this.totalPages());
    if (page !== this.page()) {
      this.pageChange.emit(page);
    }
  }
}
