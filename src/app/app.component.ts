import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {CustomTranslateService} from './_services/translate/custom-translate.service';
import {FooterComponent} from './footer/footer.component';
import {NavbarComponent} from './navbar/navbar.component';
import {Router, RouterModule, NavigationEnd} from '@angular/router';
import {APP_CONFIG} from './app.config.token';
import {MatDatepickerIntl} from '@angular/material/datepicker';
import {CustomDatepickerIntl} from './_services/util/custom-datepicker-intl.service';
import {filter, map} from 'rxjs/operators';
import {CookieConsentComponent} from './_shared-components/cookie-consent/cookie-consent.component';
import {PwaService} from './_services/util/pwa.service';
import {PwaUpdateService} from './_services/util/pwa-update.service';
import {MobileKeyboardService} from './_services/util/mobile-keyboard.service';
import {OfflineBannerComponent} from './_shared-components/offline-banner/offline-banner.component';
import {MaintenanceComponent} from './maintenance/maintenance.component';
import {PublicSettingsFacade} from './_database/settings/public-settings.facade';
import {AuthService} from './_services/auth/auth.service';
import {AccessRole} from './_models/user/access-role';
import {RedirectionEnum} from '../utils/redirection.enum';
import {SnackbarService} from './_services/util/snackbar.service';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  imports: [
    FooterComponent,
    NavbarComponent,
    RouterModule,
    CookieConsentComponent,
    OfflineBannerComponent,
    MaintenanceComponent,
    TranslatePipe,
    MatButtonModule,
    MatIconModule
  ],
  providers: [{provide: MatDatepickerIntl, useClass: CustomDatepickerIntl}],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  private readonly translateService = inject(CustomTranslateService);
  private readonly appConfig = inject(APP_CONFIG);
  private readonly router = inject(Router);
  private readonly pwaService = inject(PwaService);
  private readonly pwaUpdateService = inject(PwaUpdateService);
  private readonly _mobileKeyboardService = inject(MobileKeyboardService);
  private readonly publicSettings = inject(PublicSettingsFacade);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly destroyRef = inject(DestroyRef);

  readonly scrollContainer = viewChild<ElementRef<HTMLElement>>('scrollContainer');

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects)
    ),
    {initialValue: this.router.url}
  );
  public readonly resendingVerification = signal<boolean>(false);
  public readonly checkingVerification = signal<boolean>(false);
  private resendTimeoutId: ReturnType<typeof setTimeout> | null = null;

  public readonly isAdmin = computed(() => {
    const roles = this.authService.currentUser()?.roles ?? [];
    return roles.includes(AccessRole.ADMIN_PAGE_ACCESS) || roles.includes(AccessRole.ADMIN_CORE_SETTINGS);
  });

  public readonly showMaintenanceScreen = computed(() => {
    if (!this.publicSettings.maintenanceMode()) {
      return false;
    }
    if (this.isAdmin()) {
      return false;
    }
    const url = this.currentUrl();
    return !url.startsWith(`/${RedirectionEnum.LOGIN}`);
  });

  public readonly isMaintenanceLoginMode = computed(() => {
    return (
      this.publicSettings.maintenanceMode() &&
      !this.isAdmin() &&
      this.currentUrl().startsWith(`/${RedirectionEnum.LOGIN}`)
    );
  });

  public readonly showEmailVerificationBanner = computed(() => {
    return (
      this.authService.isLoggedIn() &&
      this.publicSettings.requireEmailVerification() &&
      !this.authService.isEmailVerified()
    );
  });

  constructor() {
    const savedLang = localStorage.getItem(this.appConfig.selected_language_key) || this.appConfig.default_language;
    this.translateService.setLanguage(savedLang);
    this.pwaUpdateService.init();

    effect(() => {
      this.currentUrl();
      const container = this.scrollContainer();
      if (container?.nativeElement) {
        container.nativeElement.scrollTop = 0;
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.resendTimeoutId) {
        clearTimeout(this.resendTimeoutId);
        this.resendTimeoutId = null;
      }
    });
  }

  public async resendVerificationEmail(): Promise<void> {
    if (this.resendingVerification()) {
      return;
    }
    this.resendingVerification.set(true);
    try {
      await this.authService.resendVerificationEmail();
      this.snackbarService.success(this.translateService.get('auth.emailVerification.sent'));
    } catch {
      this.snackbarService.error(this.translateService.get('auth.emailVerification.error'));
    } finally {
      if (this.resendTimeoutId) {
        clearTimeout(this.resendTimeoutId);
      }
      this.resendTimeoutId = setTimeout(() => {
        this.resendingVerification.set(false);
        this.resendTimeoutId = null;
      }, 30000);
    }
  }

  public async checkEmailVerification(): Promise<void> {
    if (this.checkingVerification()) {
      return;
    }
    this.checkingVerification.set(true);
    try {
      const verified = await this.authService.refreshEmailVerification();
      if (verified) {
        this.snackbarService.openSnackBar(this.translateService.get('auth.emailVerification.verified'));
      } else {
        this.snackbarService.openLongSnackBar(this.translateService.get('auth.emailVerification.notYetVerified'));
      }
    } catch {
      this.snackbarService.openLongSnackBar(this.translateService.get('auth.emailVerification.checkError'));
    } finally {
      this.checkingVerification.set(false);
    }
  }
}
