import {DOCUMENT} from '@angular/common';
import {DestroyRef, Injectable, inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {SwUpdate, VersionReadyEvent} from '@angular/service-worker';
import {filter} from 'rxjs';
import {LoggerService} from '../logger/logger.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {SnackbarService} from './snackbar.service';

@Injectable({
  providedIn: 'root'
})
export class PwaUpdateService {
  private readonly swUpdate = inject(SwUpdate, {optional: true});
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly logger = inject(LoggerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  private initialized = false;
  private updateSnackbarShown = false;

  public init(): void {
    if (this.initialized || !this.swUpdate?.isEnabled) {
      return;
    }
    this.initialized = true;

    this.swUpdate.versionUpdates
      .pipe(
        filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.promptForUpdate();
      });

    this.swUpdate.unrecoverable.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.logger.error('Service worker unrecoverable state:', event.reason);
      this.promptForUpdate();
    });

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => this.checkForUpdate())
        .catch(() => undefined);
    }
  }

  public async checkForUpdate(): Promise<boolean> {
    if (!this.swUpdate?.isEnabled) {
      return false;
    }
    try {
      return await this.swUpdate.checkForUpdate();
    } catch (err) {
      this.logger.warn('Failed to check for PWA update:', err);
      return false;
    }
  }

  public promptForUpdate(): void {
    if (this.updateSnackbarShown) {
      return;
    }
    this.updateSnackbarShown = true;
    this.snackbarService.openForeverSnackBar(
      this.translateService.get('pwa.updateAvailable'),
      this.translateService.get('pwa.refreshAction'),
      () => {
        void this.activateUpdate();
      }
    );
  }

  public async activateUpdate(): Promise<void> {
    try {
      if (this.swUpdate?.isEnabled) {
        await this.swUpdate.activateUpdate();
      }
    } catch (err) {
      this.logger.warn('Failed to activate PWA update:', err);
    } finally {
      this.document.location.reload();
    }
  }
}
