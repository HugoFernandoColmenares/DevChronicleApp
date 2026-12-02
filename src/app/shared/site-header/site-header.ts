import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '@core/services/auth.service';
import { ThemeService } from '@core/services/theme.service';
import { environment } from '@env';
import { ServiceStatusComponent } from '@shared/service-status/service-status';

@Component({
  selector: 'dev-site-header',
  imports: [RouterLink, RouterLinkActive, ServiceStatusComponent],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
})
export class SiteHeaderComponent {
  private readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);

  readonly siteName = environment.siteName;
  readonly isAdmin = this.auth.isAdmin;
}
