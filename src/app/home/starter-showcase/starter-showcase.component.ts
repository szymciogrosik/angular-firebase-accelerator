import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {DialogService} from '../../_services/util/dialog.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {LanguageEnum} from '../../_services/translate/language-enum';

export type PreviewTabId = 'account' | 'pwa' | 'privacy';

interface ShowcaseCopy {
  readonly heroTitle: string;
  readonly heroSubtitle: string;
  readonly ctaLogin: string;
  readonly ctaProfile: string;
  readonly ctaCompare: string;
  readonly previewTitle: string;
  readonly previewTabs: Record<
    PreviewTabId,
    {
      readonly label: string;
      readonly heading: string;
      readonly summary: string;
      readonly meta: string;
    }
  >;
  readonly accessTitle: string;
  readonly guestColTitle: string;
  readonly guestFeatures: ReadonlyArray<string>;
  readonly memberColTitle: string;
  readonly memberFeatures: ReadonlyArray<string>;
  readonly feedbackTitle: string;
  readonly feedbackSubtitle: string;
  readonly btnSnackbar: string;
  readonly btnSnackbarDefault: string;
  readonly btnSnackbarSuccess: string;
  readonly btnSnackbarInfo: string;
  readonly btnSnackbarWarning: string;
  readonly btnSnackbarError: string;
  readonly btnConfirmDialog: string;
  readonly btnWarnDialog: string;
  readonly snackbarMessage: string;
  readonly snackbarDefaultMessage: string;
  readonly snackbarInfoMessage: string;
  readonly snackbarWarningMessage: string;
  readonly snackbarErrorMessage: string;
  readonly confirmTitle: string;
  readonly confirmMessage: string;
  readonly warnTitle: string;
  readonly warnMessage: string;
  readonly dialogConfirmBtn: string;
  readonly dialogCancelBtn: string;
}

const SHOWCASE_COPY: Record<'pl' | 'en', ShowcaseCopy> = {
  pl: {
    heroTitle: 'Gotowy fundament aplikacji webowej i PWA',
    heroSubtitle:
      'Logowanie Google i e-mail, profil użytkownika z awatarem i usuwaniem konta, aplikacja mobilna PWA, tryb jasny/ciemny oraz obsługa języków PL i EN.',
    ctaLogin: 'Zaloguj lub utwórz konto',
    ctaProfile: 'Przejdź do profilu',
    ctaCompare: 'Co zyskujesz po zalogowaniu',
    previewTitle: 'Najważniejsze funkcje',
    previewTabs: {
      account: {
        label: 'Konto',
        heading: 'Logowanie i profil',
        summary:
          'Szybkie logowanie przez Google lub e-mail, edycja danych, wgrywanie awatara oraz możliwość trwałego usunięcia konta.',
        meta: 'Firebase Authentication · Firestore'
      },
      pwa: {
        label: 'PWA',
        heading: 'Instalacja na telefonie',
        summary:
          'Aplikacja działa jak natywna na iOS i Androidzie, z automatycznym powiadomieniem o nowej wersji po wdrożeniu.',
        meta: 'Service Worker · Jasny / Ciemny · PL / EN'
      },
      privacy: {
        label: 'RODO',
        heading: 'Prywatność i kontrola',
        summary:
          'Wbudowana zgoda na cookies, Polityka Prywatności, Regulamin oraz pełne czyszczenie danych przy usunięciu konta.',
        meta: 'Zgodność z RODO · Przejrzyste zasady'
      }
    },
    accessTitle: 'Bez logowania vs. po zalogowaniu',
    guestColTitle: 'Jako gość',
    guestFeatures: [
      'Przeglądanie aplikacji i zmiana języka (PL / EN)',
      'Przełączanie trybu jasnego i ciemnego',
      'Instalacja aplikacji jako PWA na telefonie',
      'Dostęp do dokumentów prawnych i statusu'
    ],
    memberColTitle: 'Po zalogowaniu',
    memberFeatures: [
      'Własny profil z edycją danych i zdjęciem profilowym',
      'Zmiana hasła, adresu e-mail oraz łączenie/odłączanie konta Google',
      'Synchronizacja konta na wszystkich urządzeniach',
      'Powiadomienia i ogłoszenia w aplikacji w czasie rzeczywistym',
      'Możliwość trwałego usunięcia konta i swoich danych'
    ],
    feedbackTitle: 'Przetestuj powiadomienia i okna dialogowe',
    feedbackSubtitle: 'Kliknij przycisk, aby zobaczyć jak wyglądają wbudowane snackbary oraz popupy potwierdzające.',
    btnSnackbar: 'Pokaż snackbar',
    btnSnackbarDefault: 'Snackbar domyślny',
    btnSnackbarSuccess: 'Snackbar sukces',
    btnSnackbarInfo: 'Snackbar info',
    btnSnackbarWarning: 'Snackbar ostrzeżenie',
    btnSnackbarError: 'Snackbar błąd',
    btnConfirmDialog: 'Popup potwierdzenia',
    btnWarnDialog: 'Popup ostrzegawczy',
    snackbarMessage: 'Zmiany zostały zapisane pomyślnie.',
    snackbarDefaultMessage: 'Standardowe powiadomienie systemowe.',
    snackbarInfoMessage: 'Dostępna jest nowa informacja w aplikacji.',
    snackbarWarningMessage: 'Uwaga: sprawdź wprowadzone dane przed zapisem.',
    snackbarErrorMessage: 'Wystąpił błąd podczas zapisywania zmian.',
    confirmTitle: 'Potwierdź akcję',
    confirmMessage: 'Tak wygląda standardowe okno potwierdzenia używane w całej aplikacji.',
    warnTitle: 'Uwaga: akcja nieodwracalna',
    warnMessage: 'Tak wygląda okno ostrzegawcze używane np. przy usuwaniu konta lub archiwizacji.',
    dialogConfirmBtn: 'Rozumiem',
    dialogCancelBtn: 'Anuluj'
  },
  en: {
    heroTitle: 'Ready-to-ship web & PWA foundation',
    heroSubtitle:
      'Google and email sign-in, user profile with avatar and account deletion, installable mobile PWA, light/dark theme, and PL/EN localization.',
    ctaLogin: 'Sign in or create account',
    ctaProfile: 'Go to profile',
    ctaCompare: 'What unlocks after sign-in',
    previewTitle: 'Core capabilities',
    previewTabs: {
      account: {
        label: 'Account',
        heading: 'Sign-in & profile',
        summary:
          'Quick Google or email sign-in, profile editing, avatar upload with cropping, and permanent self-service account deletion.',
        meta: 'Firebase Authentication · Firestore'
      },
      pwa: {
        label: 'PWA',
        heading: 'Installable mobile app',
        summary:
          'Works like a native app on iOS and Android with automatic update prompts whenever a new release is deployed.',
        meta: 'Service Worker · Light / Dark · PL / EN'
      },
      privacy: {
        label: 'GDPR',
        heading: 'Privacy & control',
        summary:
          'Built-in cookie consent, Privacy Policy, Terms of Service, and complete user data cleanup on account removal.',
        meta: 'GDPR-ready · Full user control'
      }
    },
    accessTitle: 'Without login vs. with an account',
    guestColTitle: 'Guest mode',
    guestFeatures: [
      'Browse the app and switch languages (PL / EN)',
      'Toggle between light and dark themes',
      'Install the app as a PWA on mobile',
      'Read legal documents and app status'
    ],
    memberColTitle: 'Signed-in user',
    memberFeatures: [
      'Personal profile with data editing and avatar upload',
      'Password and email management, plus Google account linking',
      'Account synchronization across devices',
      'Real-time in-app notifications and announcements',
      'Permanent self-service account and data deletion'
    ],
    feedbackTitle: 'Try notifications and dialogs',
    feedbackSubtitle: 'Click a button below to preview the built-in snackbars and confirmation popups.',
    btnSnackbar: 'Show snackbar',
    btnSnackbarDefault: 'Default snackbar',
    btnSnackbarSuccess: 'Success snackbar',
    btnSnackbarInfo: 'Info snackbar',
    btnSnackbarWarning: 'Warning snackbar',
    btnSnackbarError: 'Error snackbar',
    btnConfirmDialog: 'Confirmation popup',
    btnWarnDialog: 'Warning popup',
    snackbarMessage: 'Changes have been saved successfully.',
    snackbarDefaultMessage: 'Standard system notification.',
    snackbarInfoMessage: 'New information is available in the application.',
    snackbarWarningMessage: 'Warning: please review your input before saving.',
    snackbarErrorMessage: 'An error occurred while saving changes.',
    confirmTitle: 'Confirm action',
    confirmMessage: 'This is the standard confirmation dialog used across the application.',
    warnTitle: 'Warning: irreversible action',
    warnMessage: 'This is the warning dialog used for destructive actions such as deleting an account.',
    dialogConfirmBtn: 'Got it',
    dialogCancelBtn: 'Cancel'
  }
};

@Component({
  selector: 'app-starter-showcase',
  standalone: true,
  imports: [RouterLink, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './starter-showcase.component.html',
  styleUrl: './starter-showcase.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StarterShowcaseComponent {
  protected readonly rp = RedirectionEnum;

  private readonly authService = inject(AuthService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly dialogService = inject(DialogService);

  protected readonly isLoggedIn = this.authService.isLoggedIn;
  protected readonly activePreview = signal<PreviewTabId>('account');

  protected readonly copy = computed<ShowcaseCopy>(() => {
    const lang = this.translateService.selectedLanguage();
    return lang === LanguageEnum.ENGLISH ? SHOWCASE_COPY.en : SHOWCASE_COPY.pl;
  });

  protected readonly currentPreview = computed(() => this.copy().previewTabs[this.activePreview()]);

  protected selectPreview(tab: PreviewTabId): void {
    this.activePreview.set(tab);
  }

  protected scrollToComparison(): void {
    const el = document.getElementById('access-comparison');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }

  protected showDemoSnackbar(): void {
    this.snackbarService.success(this.copy().snackbarMessage);
  }

  protected showSnackbar(variant: 'default' | 'success' | 'info' | 'warning' | 'error'): void {
    const c = this.copy();
    switch (variant) {
      case 'success':
        this.snackbarService.success(c.snackbarMessage);
        break;
      case 'info':
        this.snackbarService.info(c.snackbarInfoMessage);
        break;
      case 'warning':
        this.snackbarService.warning(c.snackbarWarningMessage);
        break;
      case 'error':
        this.snackbarService.error(c.snackbarErrorMessage);
        break;
      default:
        this.snackbarService.openSnackBar(c.snackbarDefaultMessage);
        break;
    }
  }

  protected showConfirmDialog(): void {
    const c = this.copy();
    this.dialogService.openConfirmDialogWithData({
      title: c.confirmTitle,
      message: c.confirmMessage,
      popupType: DialogType.CONFIRMATION,
      confirmButtonText: c.dialogConfirmBtn,
      cancelButtonText: c.dialogCancelBtn,
      icon: 'check_circle_outline',
      iconColor: 'accent'
    });
  }

  protected showWarningDialog(): void {
    const c = this.copy();
    this.dialogService.openConfirmDialogWithData({
      title: c.warnTitle,
      message: c.warnMessage,
      popupType: DialogType.WARNING,
      confirmButtonText: c.dialogConfirmBtn,
      cancelButtonText: c.dialogCancelBtn,
      icon: 'warning_amber',
      iconColor: 'warn'
    });
  }
}
