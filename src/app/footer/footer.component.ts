import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatToolbarModule} from '@angular/material/toolbar';
import {RouterModule} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {environment} from '../../environments/environment';
import {AnalyticsConsentService} from '../_services/util/analytics-consent.service';

export interface SocialLinksConfig {
  instagram?: string;
  facebook?: string;
  github?: string;
}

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

  protected readonly socialLinks: SocialLinksConfig = (environment as {socialLinks?: SocialLinksConfig})
    .socialLinks ?? {
    instagram: 'https://www.instagram.com/szymciogrosik/',
    facebook: 'https://www.facebook.com/szymciogrosik',
    github: 'https://github.com/szymciogrosik'
  };

  protected openCookieSettings(): void {
    this.analyticsConsentService.openPreferences();
  }

  protected openLink(link: string) {
    window.open(link, '_blank', 'noopener,noreferrer');
  }
}
