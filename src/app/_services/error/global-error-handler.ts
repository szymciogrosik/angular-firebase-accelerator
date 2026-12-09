import {DOCUMENT} from '@angular/common';
import {ErrorHandler, Injectable, Injector, inject} from '@angular/core';
import {SnackbarService} from '../util/snackbar.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {LoggerService} from '../logger/logger.service';

const CHUNK_RELOAD_KEY = 'app_chunk_reload_attempted';
const CHUNK_ERROR_PATTERN =
  /ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i;

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly THROTTLE_MS = 5000;
  private lastNotificationTime = 0;

  public handleError(error: unknown): void {
    try {
      const logger = this.injector.get(LoggerService);
      logger.error('Unhandled error:', error, {source: 'GlobalErrorHandler'});
    } catch {
      // eslint-disable-next-line no-console
      console.error('Unhandled error:', error);
    }

    if (this.isChunkLoadError(error) && this.tryReloadOnce()) {
      return;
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

  private isChunkLoadError(error: unknown): boolean {
    const candidates: unknown[] = [error];
    if (error && typeof error === 'object' && 'rejection' in error) {
      candidates.push((error as {rejection?: unknown}).rejection);
    }

    return candidates.some(candidate => {
      if (!candidate) {
        return false;
      }
      if (typeof candidate === 'string') {
        return CHUNK_ERROR_PATTERN.test(candidate);
      }
      if (candidate instanceof Error) {
        return CHUNK_ERROR_PATTERN.test(candidate.name) || CHUNK_ERROR_PATTERN.test(candidate.message);
      }
      if (typeof candidate === 'object' && 'message' in candidate) {
        const message = (candidate as {message?: unknown}).message;
        return typeof message === 'string' && CHUNK_ERROR_PATTERN.test(message);
      }
      return false;
    });
  }

  private tryReloadOnce(): boolean {
    try {
      if (typeof sessionStorage === 'undefined') {
        return false;
      }
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === 'true') {
        return false;
      }
      sessionStorage.setItem(CHUNK_RELOAD_KEY, 'true');
      this.document.location.reload();
      return true;
    } catch {
      return false;
    }
  }
}
