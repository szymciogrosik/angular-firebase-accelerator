import {ChangeDetectionStrategy, Component, OnInit, inject} from '@angular/core';
import {RouterModule} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {AnalyticsConsentService} from '../../_services/util/analytics-consent.service';

@Component({
  selector: 'app-cookie-consent',
  standalone: true,
  imports: [RouterModule, TranslatePipe, MatButtonModule],
  templateUrl: './cookie-consent.component.html',
  styleUrls: ['./cookie-consent.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CookieConsentComponent implements OnInit {
  private readonly analyticsConsent = inject(AnalyticsConsentService);

  readonly visible = this.analyticsConsent.bannerVisible;
  readonly privacyRoute = '/' + RedirectionEnum.PRIVACY_POLICY;
  readonly cookiesRoute = '/' + RedirectionEnum.COOKIES;

  ngOnInit(): void {
    this.analyticsConsent.initBanner();
  }

  accept(): void {
    this.analyticsConsent.accept();
  }

  reject(): void {
    this.analyticsConsent.reject();
  }
}
