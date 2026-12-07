import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {toSignal} from '@angular/core/rxjs-interop';
import {AuthService} from '../../_services/auth/auth.service';
import {ThemeService} from '../../_services/util/theme.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {DialogService} from '../../_services/util/dialog.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {LanguageEnum} from '../../_services/translate/language-enum';
import {APP_CONFIG} from '../../app.config.token';

export type CapabilityId = 'auth' | 'profile' | 'ready';
export type PreviewTabId = 'access' | 'personalization' | 'compliance';

interface ShowcaseCopy {
  readonly heroTitle: string;
  readonly heroSubtitle: string;
  readonly ctaLogin: string;
  readonly ctaProfile: string;
  readonly ctaAdmin: string;
  readonly ctaExplore: string;

  readonly previewTitle: string;
  readonly previewSubtitle: string;
  readonly previewTabs: Record<
    PreviewTabId,
    {
      readonly shortLabel: string;
      readonly heading: string;
      readonly status: string;
      readonly summary: string;
      readonly highlight: string;
    }
  >;

  readonly capTitle: string;
  readonly capSubtitle: string;
  readonly capabilities: Record<
    CapabilityId,
    {
      readonly tabTitle: string;
      readonly tabHint: string;
      readonly title: string;
      readonly subtitle: string;
      readonly description: string;
      readonly points: ReadonlyArray<{readonly label: string; readonly value: string}>;
    }
  >;

  readonly accessTitle: string;
  readonly accessSubtitle: string;
  readonly guestColTitle: string;
  readonly guestFeatures: ReadonlyArray<string>;
  readonly memberColTitle: string;
  readonly memberFeatures: ReadonlyArray<string>;
  readonly sessionLoggedAs: string;
  readonly sessionGuestLabel: string;

  readonly sandboxTitle: string;
  readonly sandboxSubtitle: string;
  readonly themeLabel: string;
  readonly themeLight: string;
  readonly themeDark: string;
  readonly themeDisabledHint: string;
  readonly langLabel: string;
  readonly actionsLabel: string;
  readonly btnToast: string;
  readonly btnModal: string;
  readonly btnWarnModal: string;
  readonly toastDemoMsg: string;
  readonly modalDemoTitle: string;
  readonly modalDemoMsg: string;
  readonly modalWarnTitle: string;
  readonly modalWarnMsg: string;
  readonly modalConfirmBtn: string;
  readonly modalCancelBtn: string;
}

const SHOWCASE_DICTIONARY: Record<'pl' | 'en', ShowcaseCopy> = {
  pl: {
    heroTitle: 'Gotowy fundament aplikacji webowej - od logowania po profil użytkownika.',
    heroSubtitle:
      'Accelerator dostarcza kompletny zestaw podstawowych funkcji: bezpieczne logowanie, zarządzanie profilem, tryb jasny i ciemny, wielojęzyczność oraz gotowe strony prawne.',
    ctaLogin: 'Zaloguj lub utwórz konto',
    ctaProfile: 'Przejdź do profilu',
    ctaAdmin: 'Panel administratora',
    ctaExplore: 'Zobacz możliwości',

    previewTitle: 'Co dostajesz na start',
    previewSubtitle: 'Przełącz zakładkę, aby zobaczyć gotowe moduły aplikacji.',
    previewTabs: {
      access: {
        shortLabel: 'Dostęp',
        heading: 'Logowanie i role',
        status: 'Gotowe do użycia',
        summary: 'Rejestracja i logowanie przez Google lub e-mail z natychmiastową kontrolą uprawnień.',
        highlight: 'Bezpieczny dostęp do konta na każdym urządzeniu.'
      },
      personalization: {
        shortLabel: 'Personalizacja',
        heading: 'Motyw i język',
        status: 'PL / EN · Jasny / Ciemny',
        summary: 'Użytkownik sam wybiera tryb jasny lub ciemny oraz język interfejsu bez przeładowania strony.',
        highlight: 'Spójny wygląd na telefonie, tablecie i komputerze.'
      },
      compliance: {
        shortLabel: 'Zgodność',
        heading: 'RODO i przejrzystość',
        status: 'Komplet dokumentów',
        summary: 'Wbudowana zgoda na cookies, Polityka Prywatności, Regulamin oraz strona statusu aplikacji.',
        highlight: 'Aplikacja gotowa do publikacji od pierwszego dnia.'
      }
    },

    capTitle: 'Najważniejsze możliwości akceleratora',
    capSubtitle: 'Wybierz obszar, aby sprawdzić, jak ułatwia start i codzienną pracę z aplikacją.',
    capabilities: {
      auth: {
        tabTitle: 'Logowanie i bezpieczeństwo',
        tabHint: 'Dostęp do konta',
        title: 'Bezpieczne logowanie i kontrola dostępu',
        subtitle: 'Google · E-mail i hasło · Role użytkowników',
        description:
          'Użytkownicy mogą założyć konto lub zalogować się jednym kliknięciem przez Google. System automatycznie pilnuje uprawnień i oddziela widoki standardowe od chronionych.',
        points: [
          {label: 'Metody logowania', value: 'Konto Google oraz klasyczny e-mail z hasłem'},
          {label: 'Ochrona widoków', value: 'Dostęp do sekcji dopasowany do roli użytkownika'},
          {label: 'Wygoda', value: 'Automatyczne zapamiętywanie sesji i szybkie wylogowanie'}
        ]
      },
      profile: {
        tabTitle: 'Profil i ustawienia',
        tabHint: 'Konto użytkownika',
        title: 'Kompletny profil użytkownika',
        subtitle: 'Dane osobowe · Zdjęcie profilowe · Zmiana hasła',
        description:
          'Każdy zalogowany użytkownik ma własne miejsce do aktualizacji danych, ustawienia zdjęcia profilowego oraz bezpiecznej zmiany hasła z czytelną walidacją.',
        points: [
          {label: 'Edycja danych', value: 'Szybka aktualizacja imienia, nazwiska i danych konta'},
          {label: 'Zdjęcie profilowe', value: 'Wygodne dodawanie i kadrowanie awatara w oknie aplikacji'},
          {label: 'Bezpieczeństwo konta', value: 'Dedykowany formularz zmiany hasła z weryfikacją'}
        ]
      },
      ready: {
        tabTitle: 'Gotowość produkcyjna',
        tabHint: 'UX i zgodność',
        title: 'Spójny interfejs i gotowe elementy UX',
        subtitle: 'Responsywność · Dialogi · Dokumenty prawne',
        description:
          'Aplikacja od razu posiada dopracowaną nawigację, spójny system okien dialogowych i powiadomień oraz komplet stron prawnych wymaganych przy publikacji usługi.',
        points: [
          {label: 'Skalowanie', value: 'Wygodna obsługa od małego ekranu telefonu po szeroki monitor'},
          {label: 'Komunikacja z użytkownikiem', value: 'Jednolite powiadomienia i okna potwierdzeń'},
          {label: 'Dokumenty prawne', value: 'Polityka prywatności, regulamin i baner cookies'}
        ]
      }
    },

    accessTitle: 'Tryb gościa vs. konto użytkownika',
    accessSubtitle: 'Sprawdź, co możesz przetestować od razu, a co odblokowuje się po zalogowaniu.',
    guestColTitle: 'Bez logowania (Gość)',
    guestFeatures: [
      'Przegląd głównych możliwości i struktury aplikacji',
      'Przełączanie motywu jasnego/ciemnego oraz języka (PL/EN)',
      'Testowanie wbudowanych powiadomień i okien dialogowych',
      'Dostęp do stron prawnych i statusu aplikacji'
    ],
    memberColTitle: 'Po zalogowaniu (Konto)',
    memberFeatures: [
      'Edycja danych profilu i bezpieczna zmiana hasła',
      'Ustawienie i zmiana własnego zdjęcia profilowego',
      'Zapisywanie ustawień i przypisanych uprawnień konta',
      'Dostęp do dedykowanych sekcji dla zalogowanych użytkowników'
    ],
    sessionLoggedAs: 'Zalogowano jako',
    sessionGuestLabel: 'Przeglądasz aplikację jako gość',

    sandboxTitle: 'Piaskownica interfejsu',
    sandboxSubtitle: 'Przetestuj na żywo zmianę motywu, języka oraz wbudowane powiadomienia.',
    themeLabel: 'Motyw kolorystyczny',
    themeLight: 'Jasny',
    themeDark: 'Ciemny',
    themeDisabledHint: 'Tryb ciemny jest wyłączony w ustawieniach globalnych.',
    langLabel: 'Język interfejsu',
    actionsLabel: 'Powiadomienia i dialogi',
    btnToast: 'Pokaż powiadomienie',
    btnModal: 'Dialog informacyjny',
    btnWarnModal: 'Dialog ostrzegawczy',
    toastDemoMsg: 'Powiadomienie zostało wyświetlone poprawnie.',
    modalDemoTitle: 'Okno informacyjne',
    modalDemoMsg:
      'W ten sposób aplikacja prezentuje użytkownikowi ważne informacje i potwierdzenia w spójnym, czytelnym oknie.',
    modalWarnTitle: 'Potwierdzenie operacji',
    modalWarnMsg:
      'W ten sposób aplikacja prosi użytkownika o potwierdzenie przed usunięciem danych lub zmianą ustawień konta.',
    modalConfirmBtn: 'Rozumiem',
    modalCancelBtn: 'Zamknij'
  },
  en: {
    heroTitle: 'A ready-to-use web app foundation - from sign-in to user profile.',
    heroSubtitle:
      'The accelerator provides the essential building blocks out of the box: secure authentication, user profile management, light and dark themes, bilingual support, and legal pages.',
    ctaLogin: 'Sign in or create account',
    ctaProfile: 'Open your profile',
    ctaAdmin: 'Admin panel',
    ctaExplore: 'Explore capabilities',

    previewTitle: 'Included out of the box',
    previewSubtitle: 'Switch tabs to preview the built-in application modules.',
    previewTabs: {
      access: {
        shortLabel: 'Access',
        heading: 'Sign-in & roles',
        status: 'Ready to use',
        summary: 'Sign up and log in with Google or email with built-in role-based access control.',
        highlight: 'Secure account access across all your devices.'
      },
      personalization: {
        shortLabel: 'Appearance',
        heading: 'Theme & language',
        status: 'PL / EN · Light / Dark',
        summary: 'Users can switch between light and dark themes and languages instantly without reloading.',
        highlight: 'Consistent layout across phones, tablets, and desktops.'
      },
      compliance: {
        shortLabel: 'Compliance',
        heading: 'GDPR & trust',
        status: 'Complete legal kit',
        summary: 'Built-in cookie consent, Privacy Policy, Terms of Service, and application status page.',
        highlight: 'Ready for public launch from day one.'
      }
    },

    capTitle: 'Core accelerator capabilities',
    capSubtitle: 'Select an area to see how it simplifies launching and using the application.',
    capabilities: {
      auth: {
        tabTitle: 'Sign-in & security',
        tabHint: 'Account access',
        title: 'Secure sign-in and access control',
        subtitle: 'Google · Email & password · User roles',
        description:
          'Users can create an account or sign in with one click using Google. The app manages permissions automatically and separates standard views from protected areas.',
        points: [
          {label: 'Sign-in methods', value: 'Google account and standard email with password'},
          {label: 'Protected views', value: 'Access tailored to each user’s assigned roles'},
          {label: 'Convenience', value: 'Persistent sessions and instant sign-out'}
        ]
      },
      profile: {
        tabTitle: 'Profile & settings',
        tabHint: 'User account',
        title: 'Complete user profile',
        subtitle: 'Personal details · Profile photo · Password update',
        description:
          'Every signed-in user gets a dedicated space to update personal details, manage their profile picture, and change their password with clear validation.',
        points: [
          {label: 'Profile editing', value: 'Quick updates to name and account details'},
          {label: 'Profile picture', value: 'Built-in avatar upload and cropping right in the app'},
          {label: 'Account security', value: 'Dedicated password change flow with verification'}
        ]
      },
      ready: {
        tabTitle: 'Production readiness',
        tabHint: 'UX & compliance',
        title: 'Cohesive interface and ready UX patterns',
        subtitle: 'Responsive · Dialogs · Legal pages',
        description:
          'The application ships with polished navigation, unified notifications and confirmation dialogs, and the legal pages required to publish a modern service.',
        points: [
          {label: 'Responsive design', value: 'Comfortable experience from 360px mobile to wide desktop'},
          {label: 'User feedback', value: 'Consistent toast notifications and confirmation modals'},
          {label: 'Legal documents', value: 'Privacy Policy, Terms of Service, and cookie banner'}
        ]
      }
    },

    accessTitle: 'Guest mode vs. signed-in account',
    accessSubtitle: 'See what works immediately without an account and what unlocks after signing in.',
    guestColTitle: 'Without login (Guest)',
    guestFeatures: [
      'Overview of core capabilities and application structure',
      'Live Light/Dark theme and Polish/English language switching',
      'Testing built-in notifications and confirmation dialogs',
      'Access to legal pages and application status'
    ],
    memberColTitle: 'With account (Member)',
    memberFeatures: [
      'Profile editing and secure password updates',
      'Setting and updating your own profile picture',
      'Saved account settings and assigned permissions',
      'Access to dedicated signed-in user views'
    ],
    sessionLoggedAs: 'Signed in as',
    sessionGuestLabel: 'Browsing in guest mode',

    sandboxTitle: 'Interface sandbox',
    sandboxSubtitle: 'Try theme switching, localization, and built-in notifications live.',
    themeLabel: 'Color theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeDisabledHint: 'Dark mode is currently disabled in global settings.',
    langLabel: 'Interface language',
    actionsLabel: 'Notifications & dialogs',
    btnToast: 'Show notification',
    btnModal: 'Info dialog',
    btnWarnModal: 'Warning dialog',
    toastDemoMsg: 'Notification displayed successfully.',
    modalDemoTitle: 'Information dialog',
    modalDemoMsg:
      'This is how the application presents important updates and confirmations in a clear, consistent dialog.',
    modalWarnTitle: 'Action confirmation',
    modalWarnMsg:
      'This is how the application requests confirmation before removing data or changing account settings.',
    modalConfirmBtn: 'Got it',
    modalCancelBtn: 'Close'
  }
};

@Component({
  selector: 'app-starter-showcase',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './starter-showcase.component.html',
  styleUrls: ['./starter-showcase.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StarterShowcaseComponent {
  private readonly authService = inject(AuthService);
  private readonly themeService = inject(ThemeService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly publicSettings = inject(PublicSettingsFacade);
  private readonly snackbarService = inject(SnackbarService);
  private readonly dialogService = inject(DialogService);
  private readonly appConfig = inject(APP_CONFIG);

  protected readonly rp = RedirectionEnum;
  protected readonly LanguageEnum = LanguageEnum;

  protected readonly user = this.authService.currentUser;
  protected readonly isLoggedIn = this.authService.isLoggedIn;
  protected readonly allowDarkMode = this.publicSettings.allowDarkMode;

  protected readonly isDarkTheme = toSignal(this.themeService.isDarkTheme$, {initialValue: false});

  protected readonly activeCapability = signal<CapabilityId>('auth');
  protected readonly activePreview = signal<PreviewTabId>('access');

  protected readonly currentLang = computed<'pl' | 'en'>(() => {
    const selected = this.translateService.selectedLanguage() || this.appConfig.default_language;
    return selected === LanguageEnum.ENGLISH ? 'en' : 'pl';
  });

  protected readonly copy = computed<ShowcaseCopy>(() => SHOWCASE_DICTIONARY[this.currentLang()]);

  protected readonly currentCapabilityDetails = computed(() => {
    return this.copy().capabilities[this.activeCapability()];
  });

  protected readonly currentPreviewDetails = computed(() => {
    return this.copy().previewTabs[this.activePreview()];
  });

  protected selectCapability(cap: CapabilityId): void {
    this.activeCapability.set(cap);
  }

  protected selectPreview(tab: PreviewTabId): void {
    this.activePreview.set(tab);
  }

  protected setTheme(wantDark: boolean): void {
    if (!this.allowDarkMode()) return;
    if (this.isDarkTheme() !== wantDark) {
      this.themeService.toggleTheme();
    }
  }

  protected setLanguage(lang: LanguageEnum): void {
    if (this.currentLang() !== lang) {
      this.translateService.setLanguage(lang);
    }
  }

  protected scrollToCapabilities(): void {
    const el = document.getElementById('capabilities-section');
    el?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  protected triggerDemoToast(): void {
    this.snackbarService.openSnackBar(this.copy().toastDemoMsg);
  }

  protected triggerInfoModal(): void {
    const c = this.copy();
    this.dialogService.openConfirmDialogWithData({
      title: c.modalDemoTitle,
      popupType: DialogType.CONFIRMATION,
      message: c.modalDemoMsg,
      cancelButtonText: null,
      confirmButtonText: c.modalConfirmBtn,
      icon: 'info',
      iconColor: 'accent'
    });
  }

  protected triggerWarningModal(): void {
    const c = this.copy();
    this.dialogService.openConfirmDialogWithData({
      title: c.modalWarnTitle,
      popupType: DialogType.WARNING,
      message: c.modalWarnMsg,
      cancelButtonText: c.modalCancelBtn,
      confirmButtonText: c.modalConfirmBtn,
      icon: 'verified_user',
      iconColor: 'accent'
    });
  }
}
