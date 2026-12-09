import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatToolbarModule} from '@angular/material/toolbar';
import {RouterModule} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {APP_CONFIG, SocialLinksConfig} from '../app.config.token';
import {AnalyticsConsentService} from '../_services/util/analytics-consent.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss'],
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatToolbarModule, RouterModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent {
  protected readonly rp = RedirectionEnum;
  private readonly analyticsConsentService = inject(AnalyticsConsentService);
  private readonly appConfig = inject(APP_CONFIG, {optional: true});

  protected readonly socialLinks: SocialLinksConfig = this.appConfig?.socialLinks ?? {};

  protected openCookieSettings(): void {
    this.analyticsConsentService.openPreferences();
  }

  protected openLink(link: string) {
    window.open(link, '_blank', 'noopener,noreferrer');
  }
}
