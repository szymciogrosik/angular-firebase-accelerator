import {enableProdMode, ErrorHandler, isDevMode, provideZonelessChangeDetection} from '@angular/core';
import {provideServiceWorker} from '@angular/service-worker';
import {bootstrapApplication} from '@angular/platform-browser';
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
import {AppComponent} from './app/app.component';
import {appRoutes} from './app/app.routes';
import {environment} from './environments/environment';
import {provideTranslateHttpLoader} from '@ngx-translate/http-loader';
import {AssetsService} from './app/_services/util/assets.service';
import {provideLuxonDateAdapter} from '@angular/material-luxon-adapter';
import {MatPaginatorIntl} from '@angular/material/paginator';
import {CustomPaginatorIntl} from './app/_services/util/custom-paginator-intl.service';
import {APP_CONFIG} from './app/app.config.token';
import {GlobalErrorHandler} from './app/_services/error/global-error-handler';
import {httpErrorInterceptor} from './app/_services/http/http-error.interceptor';
import {LocalizedTitleStrategy} from './app/_services/util/localized-title.strategy';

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

if (environment.production) {
  enableProdMode();
}

const envConfig = environment as typeof environment & {
  useEmulators?: boolean;
  appCheckSiteKey?: string;
};

const cookieConsentValue = typeof window !== 'undefined' ? localStorage.getItem('cookie_consent') : null;
const hasCookieConsent =
  cookieConsentValue === 'all' || (cookieConsentValue !== null && cookieConsentValue !== 'essential');

if (!environment.production && envConfig.appCheckSiteKey && typeof self !== 'undefined') {
  (self as unknown as Record<string, unknown>)['FIREBASE_APPCHECK_DEBUG_TOKEN'] = true;
}

const optionalProviders = [
  ...(envConfig.appCheckSiteKey
    ? [
        provideAppCheck(() =>
          initializeAppCheck(undefined, {
            provider: new ReCaptchaV3Provider(envConfig.appCheckSiteKey!),
            isTokenAutoRefreshEnabled: true
          })
        )
      ]
    : []),
  ...(hasCookieConsent ? [provideAnalytics(() => getAnalytics())] : [])
];

bootstrapApplication(AppComponent, {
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
      if (envConfig.useEmulators) {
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
      if (envConfig.useEmulators) {
        connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
      }
      return firestore;
    }),
    ...optionalProviders,
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    {provide: MatPaginatorIntl, useClass: CustomPaginatorIntl}
  ]
}).catch(error => {
  console.error('Init failed: ' + error);
});
