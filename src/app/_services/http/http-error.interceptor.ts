import {HttpErrorResponse, HttpInterceptorFn} from '@angular/common/http';
import {inject, Injector} from '@angular/core';
import {catchError, throwError} from 'rxjs';
import {SnackbarService} from '../util/snackbar.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {LoggerService} from '../logger/logger.service';

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        try {
          const logger = injector.get(LoggerService);
          logger.error(`HTTP error ${error.status} for ${req.url}:`, error, {
            source: 'httpErrorInterceptor',
            status: error.status,
            url: req.url
          });
        } catch {
          // eslint-disable-next-line no-console
          console.error(`HTTP error ${error.status} for ${req.url}:`, error);
        }

        if (error.status === 0 || error.status >= 500) {
          try {
            const snackbarService = injector.get(SnackbarService);
            const translateService = injector.get(CustomTranslateService);
            const key = error.status === 0 ? 'error.network' : 'error.server';
            snackbarService.error(translateService.get(key));
          } catch {
            // Avoid circular DI errors if an HTTP request fails during app bootstrap (e.g. i18n load)
          }
        }
      }
      return throwError(() => error);
    })
  );
};
