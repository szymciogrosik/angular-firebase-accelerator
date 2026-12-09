import {ErrorHandler, Injectable, Injector, inject} from '@angular/core';
import {SnackbarService} from '../util/snackbar.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {LoggerService} from '../logger/logger.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);
  private readonly THROTTLE_MS = 5000;
  private lastNotificationTime = 0;

  public handleError(error: unknown): void {
    try {
      const logger = this.injector.get(LoggerService);
      logger.error('Unhandled error:', error, {source: 'GlobalErrorHandler'});
    } catch {
      console.error('Unhandled error:', error);
    }

    const now = Date.now();
    if (now - this.lastNotificationTime < this.THROTTLE_MS) {
      return;
    }

    this.lastNotificationTime = now;

    try {
      const snackbarService = this.injector.get(SnackbarService);
      const translateService = this.injector.get(CustomTranslateService);
      snackbarService.error(translateService.get('error.unexpected'));
    } catch {
      // Avoid recursive errors if DI or UI services are unavailable during bootstrap
    }
  }
}
