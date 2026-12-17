import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {PublicSettingsFacade} from './_database/settings/public-settings.facade';
import {AuthService} from './_services/auth/auth.service';
import {CustomTranslateService} from './_services/translate/custom-translate.service';
import {AnalyticsConsentService} from './_services/util/analytics-consent.service';
import {MobileKeyboardService} from './_services/util/mobile-keyboard.service';
import {NetworkStatusService} from './_services/util/network-status.service';
import {PwaUpdateService} from './_services/util/pwa-update.service';
import {PwaService} from './_services/util/pwa.service';
import {SnackbarService} from './_services/util/snackbar.service';
import {ThemeService} from './_services/util/theme.service';
import {AnnouncementFacade} from './_services/announcement/announcement.facade';
import {AppComponent} from './app.component';
import {APP_CONFIG} from './app.config.token';

describe('AppComponent', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let pwaUpdateMock: {init: ReturnType<typeof vi.fn>};
  let snackbarMock: {success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>};
  let authServiceMock: {
    currentUser: ReturnType<typeof signal>;
    isLoggedIn: ReturnType<typeof signal<boolean>>;
    isEmailVerified: ReturnType<typeof signal<boolean>>;
    isLoading: ReturnType<typeof signal<boolean>>;
    loggedUser: ReturnType<typeof vi.fn>;
    resendVerificationEmail: ReturnType<typeof vi.fn>;
    reloadEmailVerificationStatus: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    pwaUpdateMock = {init: vi.fn()};
    snackbarMock = {success: vi.fn(), error: vi.fn()};
    authServiceMock = {
      currentUser: signal(null),
      isLoggedIn: signal(false),
      isEmailVerified: signal(true),
      isLoading: signal(false),
      loggedUser: vi.fn(() => of(null)),
      resendVerificationEmail: vi.fn().mockResolvedValue(undefined),
      reloadEmailVerificationStatus: vi.fn().mockResolvedValue(true)
    };

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        {
          provide: APP_CONFIG,
          useValue: {
            production: false,
            buildVersion: '1.0.0',
            default_language: 'pl',
            selected_language_key: 'Language',
            firebase: {
              apiKey: '',
              authDomain: '',
              projectId: '',
              messagingSenderId: '',
              appId: '',
              measurementId: ''
            },
            cloudinary: {cloudName: '', uploadPreset: ''}
          }
        },
        {
          provide: CustomTranslateService,
          useValue: {
            setLanguage: vi.fn(),
            get: vi.fn((k: string) => k),
            getCurrentLanguage: vi.fn(() => 'pl'),
            getCurrentLanguageSignal: signal('pl'),
            selectedLanguage: signal('pl')
          }
        },
        {provide: PwaService, useValue: {isStandalone: signal(false), canShowInstallButton: signal(false)}},
        {provide: PwaUpdateService, useValue: pwaUpdateMock},
        {provide: MobileKeyboardService, useValue: {}},
        {provide: NetworkStatusService, useValue: {isOnline: signal(true)}},
        {
          provide: AnnouncementFacade,
          useValue: {
            announcements: signal([]),
            unreadCount: signal(0),
            isLoading: signal(false),
            error: signal(null)
          }
        },
        {
          provide: ThemeService,
          useValue: {
            isDarkTheme$: of(false),
            allowDarkMode$: of(true),
            isDarkMode: signal(false),
            toggleTheme: vi.fn()
          }
        },
        {provide: AnalyticsConsentService, useValue: {bannerVisible: signal(false), initBanner: vi.fn()}},
        {
          provide: PublicSettingsFacade,
          useValue: {
            maintenanceMode: signal(false),
            requireEmailVerification: signal(false),
            allowForRegistering: signal(true),
            announcementsEnabled: signal(false)
          }
        },
        {provide: AuthService, useValue: authServiceMock},
        {provide: SnackbarService, useValue: snackbarMock}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and initialize PwaUpdateService', () => {
    expect(component).toBeTruthy();
    expect(pwaUpdateMock.init).toHaveBeenCalledTimes(1);
  });

  it('should call snackbarService.success when resendVerificationEmail succeeds', async () => {
    await component.resendVerificationEmail();
    expect(authServiceMock.resendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(snackbarMock.success).toHaveBeenCalledWith('auth.emailVerification.sent');
  });

  it('should call snackbarService.error when resendVerificationEmail fails', async () => {
    authServiceMock.resendVerificationEmail.mockRejectedValueOnce(new Error('rate limit'));
    await component.resendVerificationEmail();
    expect(snackbarMock.error).toHaveBeenCalledWith('auth.emailVerification.error');
  });
});
