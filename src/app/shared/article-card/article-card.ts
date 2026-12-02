import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArticleMetadata } from '@core/models/article.model';
import { markerTone } from '@shared/catalog/marker-tone';
import { TagComponent } from '@shared/tag/tag';

@Component({
  selector: 'dev-article-card',
  imports: [DatePipe, RouterLink, TagComponent],
  templateUrl: './article-card.html',
  styleUrl: './article-card.css',
})
export class ArticleCardComponent {
  readonly article = input.required<ArticleMetadata>();
  readonly featured = input(false);
  readonly compact = input(false);
  readonly markerTone = computed(() => markerTone(this.article().slug));
}
