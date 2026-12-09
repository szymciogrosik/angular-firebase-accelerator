import {DOCUMENT} from '@angular/common';
import {computed, DestroyRef, effect, inject, Injectable, isDevMode, signal} from '@angular/core';
import {SwUpdate, VersionReadyEvent} from '@angular/service-worker';
import {filter} from 'rxjs/operators';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from './dialog.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {SnackbarService} from './snackbar.service';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly publicSettings = inject(PublicSettingsFacade);
  private readonly swUpdate = inject(SwUpdate, {optional: true});
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly dialogService = inject(DialogService);

  private readonly deferredPrompt = signal<BeforeInstallPromptEvent | null>(null);
  private readonly isStandalone = signal<boolean>(this.detectStandalone());
  private readonly isIosDevice = this.detectIos();

  private updateListenerAttached = false;
  private updateSnackbarShown = false;
  private updateCheckIntervalId: ReturnType<typeof setInterval> | null = null;
  private readonly updateCheckIntervalMs = 15 * 60 * 1000;

  public readonly canShowInstallButton = computed(() => {
    if (!this.publicSettings.allowPwa() || this.isStandalone()) {
      return false;
    }
    if (this.isIosDevice) {
      return true;
    }
    return this.deferredPrompt() !== null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.clearUpdateCheckInterval());
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeinstallprompt', (event: Event) => {
        event.preventDefault();
        this.deferredPrompt.set(event as BeforeInstallPromptEvent);
      });

      window.addEventListener('appinstalled', () => {
        this.deferredPrompt.set(null);
        this.isStandalone.set(true);
      });
    }

    effect(() => {
      const settings = this.publicSettings.settings();
      if (settings === undefined) {
        return; // Wait until Firestore settings have loaded
      }

      const enabled = settings?.allowPwa ?? false;
      if (enabled) {
        this.enablePwa();
      } else {
        this.disablePwa();
      }
    });
  }

  public async promptInstall(): Promise<void> {
    if (!this.publicSettings.allowPwa()) {
      return;
    }

    const promptEvent = this.deferredPrompt();
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        this.deferredPrompt.set(null);
      }
      return;
    }

    if (this.isIosDevice) {
      this.dialogService.openConfirmDialogWithData({
        title: this.translateService.get('pwa.iosInstall.title'),
        popupType: DialogType.CONFIRMATION,
        message: this.translateService.get('pwa.iosInstall.message'),
        cancelButtonText: null,
        confirmButtonText: this.translateService.get('pwa.iosInstall.confirm'),
        icon: 'ios_share',
        iconColor: 'accent'
      });
    }
  }

  private detectStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    const nav = window.navigator as Navigator & {standalone?: boolean};
    return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
  }

  private detectIos(): boolean {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isClassicIos = /iPhone|iPad|iPod/i.test(ua);
    const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return isClassicIos || isIpadOs;
  }

  private enablePwa(): void {
    this.attachManifestLink();

    if (!isDevMode() && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('ngsw-worker.js').then(registration => {
        this.watchForUpdates(registration);
      }).catch(err => {
        console.error('PWA Service Worker registration failed:', err);
      });
    }

    if (this.swUpdate?.isEnabled && !this.updateListenerAttached) {
      this.updateListenerAttached = true;
      this.swUpdate.versionUpdates
        .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
        .subscribe(() => this.showUpdateSnackbar());
    }
  }

  private watchForUpdates(registration: ServiceWorkerRegistration): void {
    if (this.updateListenerAttached) {
      return;
    }
    this.updateListenerAttached = true;

    const notifyWhenInstalled = (worker: ServiceWorker | null): void => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          this.showUpdateSnackbar();
        }
      });
    };

    if (registration.waiting && navigator.serviceWorker.controller) {
      this.showUpdateSnackbar();
    }

    registration.addEventListener('updatefound', () => {
      notifyWhenInstalled(registration.installing);
    });

    navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
      if (event.data?.type === 'VERSION_READY') {
        this.showUpdateSnackbar();
      }
    });

    this.checkForUpdates(registration);

    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible' && this.publicSettings.allowPwa()) {
        this.checkForUpdates(registration);
      }
    });

    if (typeof window !== 'undefined' && this.updateCheckIntervalId === null) {
      this.updateCheckIntervalId = setInterval(() => {
        if (this.document.visibilityState === 'visible' && this.publicSettings.allowPwa() && !this.updateSnackbarShown) {
          this.checkForUpdates(registration);
        }
      }, this.updateCheckIntervalMs);
    }
  }

  private checkForUpdates(registration: ServiceWorkerRegistration): void {
    registration.update().catch(() => {});
    const worker = registration.active ?? navigator.serviceWorker.controller;
    worker?.postMessage({action: 'CHECK_FOR_UPDATES'});
  }

  private showUpdateSnackbar(): void {
    if (this.updateSnackbarShown) {
      return;
    }
    this.updateSnackbarShown = true;
    this.snackbarService.openForeverSnackBar(
      this.translateService.get('pwa.updateAvailable'),
      this.translateService.get('pwa.reload'),
      () => {
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.controller?.postMessage({action: 'ACTIVATE_UPDATE'});
        }
        this.document.location.reload();
      }
    );
  }

  private disablePwa(): void {
    this.removeManifestLink();
    this.clearUpdateCheckInterval();
    this.updateListenerAttached = false;
    this.updateSnackbarShown = false;

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        for (const registration of registrations) {
          registration.unregister();
        }
      }).catch(err => console.error('PWA Service Worker unregister failed:', err));
    }

    if (typeof caches !== 'undefined') {
      caches.keys().then(keys => {
        for (const key of keys) {
          if (key.startsWith('ngsw:')) {
            caches.delete(key);
          }
        }
      }).catch(err => console.error('PWA cache cleanup failed:', err));
    }
  }

  private attachManifestLink(): void {
    const existing = this.document.head.querySelector('link[rel="manifest"]');
    if (!existing) {
      const link = this.document.createElement('link');
      link.rel = 'manifest';
      link.href = 'manifest.webmanifest';
      this.document.head.appendChild(link);
    }
  }

  private removeManifestLink(): void {
    const existing = this.document.head.querySelector('link[rel="manifest"]');
    if (existing) {
      existing.remove();
    }
  }

  private clearUpdateCheckInterval(): void {
    if (this.updateCheckIntervalId !== null) {
      clearInterval(this.updateCheckIntervalId);
      this.updateCheckIntervalId = null;
    }
  }
}
