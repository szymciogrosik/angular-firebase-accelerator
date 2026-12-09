import {ApplicationConfig, ErrorHandler, isDevMode, provideZonelessChangeDetection} from '@angular/core';
import {provideServiceWorker} from '@angular/service-worker';
import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling} from '@angular/router';
import {initializeApp, provideFirebaseApp} from '@angular/fire/app';
import {connectAuthEmulator, getAuth, provideAuth} from '@angular/fire/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  provideFirestore
} from '@angular/fire/firestore';
import {getAnalytics, provideAnalytics} from '@angular/fire/analytics';
import {getApp} from 'firebase/app';
import {initializeAppCheck, provideAppCheck, ReCaptchaV3Provider} from '@angular/fire/app-check';
import {provideTranslateService} from '@ngx-translate/core';
import {provideTranslateHttpLoader} from '@ngx-translate/http-loader';
import {provideLuxonDateAdapter} from '@angular/material-luxon-adapter';
import {MatPaginatorIntl} from '@angular/material/paginator';
import {MAT_DIALOG_DEFAULT_OPTIONS} from '@angular/material/dialog';
import {appRoutes} from './app.routes';
import {environment} from '../environments/environment';
import {AssetsService} from './_services/util/assets.service';
import {CustomPaginatorIntl} from './_services/util/custom-paginator-intl.service';
import {APP_CONFIG} from './app.config.token';
import {GlobalErrorHandler} from './_services/error/global-error-handler';
import {httpErrorInterceptor} from './_services/http/http-error.interceptor';
import {LocalizedTitleStrategy} from './_services/util/localized-title.strategy';

const CUSTOM_DATE_FORMATS = {
  parse: {
    dateInput: 'dd.MM.yyyy',
    timeInput: 'HH:mm:ss'
  },
  display: {
    dateInput: 'dd.MM.yyyy',
    monthYearLabel: 'LLLL yyyy',
    dateA11yLabel: 'dd LLLL yyyy',
    monthYearA11yLabel: 'LLLL yyyy',
    timeInput: 'HH:mm:ss',
    timeOptionLabel: 'HH:mm:ss'
  }
};

const appCheckSiteKey = environment.appCheckSiteKey;

const cookieConsentValue = typeof window !== 'undefined' ? localStorage.getItem('cookie_consent') : null;
const hasCookieConsent =
  cookieConsentValue === 'all' || (cookieConsentValue !== null && cookieConsentValue !== 'essential');

if (!environment.production && appCheckSiteKey && typeof self !== 'undefined') {
  (self as unknown as Record<string, unknown>)['FIREBASE_APPCHECK_DEBUG_TOKEN'] = true;
}

const optionalProviders = [
  ...(appCheckSiteKey
    ? [
        provideAppCheck(() =>
          initializeAppCheck(undefined, {
            provider: new ReCaptchaV3Provider(appCheckSiteKey),
            isTokenAutoRefreshEnabled: true
          })
        )
      ]
    : []),
  ...(hasCookieConsent ? [provideAnalytics(() => getAnalytics())] : [])
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    {provide: ErrorHandler, useClass: GlobalErrorHandler},
    {provide: APP_CONFIG, useValue: environment},
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: AssetsService.BASE_PATH + 'i18n/',
        suffix: `.json?v=${environment.buildVersion}`
      }),
      fallbackLang: `${environment.default_language}`,
      lang: `${environment.default_language}`
    }),
    provideRouter(
      appRoutes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled'
      })
    ),
    {provide: TitleStrategy, useClass: LocalizedTitleStrategy},
    provideLuxonDateAdapter(CUSTOM_DATE_FORMATS),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => {
      const auth = getAuth();
      if (environment.useEmulators) {
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
      }
      return auth;
    }),
    provideFirestore(() => {
      const firestore = initializeFirestore(getApp(), {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      });
      if (environment.useEmulators) {
        connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
      }
      return firestore;
    }),
    ...optionalProviders,
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerImmediately'
    }),
    {provide: MatPaginatorIntl, useClass: CustomPaginatorIntl},
    {provide: MAT_DIALOG_DEFAULT_OPTIONS, useValue: {restoreFocus: false}}
  ]
};
