import {DOCUMENT} from '@angular/common';
import {computed, DestroyRef, effect, inject, Injectable, isDevMode, signal} from '@angular/core';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from './dialog.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {LoggerService} from '../logger/logger.service';
import {PwaUpdateService} from './pwa-update.service';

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
  private readonly translateService = inject(CustomTranslateService);
  private readonly dialogService = inject(DialogService);
  private readonly logger = inject(LoggerService);
  private readonly pwaUpdateService = inject(PwaUpdateService);

  private readonly deferredPrompt = signal<BeforeInstallPromptEvent | null>(null);
  private readonly isStandalone = signal<boolean>(this.detectStandalone());
  private readonly isIosDevice = this.detectIos();

  private updateCheckIntervalId: ReturnType<typeof setInterval> | null = null;
  private readonly updateCheckIntervalMs = 15 * 60 * 1000;

  private visibilityChangeListener: (() => void) | null = null;
  private windowFocusListener: (() => void) | null = null;
  private beforeInstallPromptListener: ((event: Event) => void) | null = null;
  private appInstalledListener: (() => void) | null = null;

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
    this.destroyRef.onDestroy(() => {
      this.clearUpdateCheckInterval();
      this.detachUpdateListeners();
      this.detachInstallListeners();
    });

    if (typeof window !== 'undefined') {
      this.beforeInstallPromptListener = (event: Event) => {
        event.preventDefault();
        this.deferredPrompt.set(event as BeforeInstallPromptEvent);
      };
      this.appInstalledListener = () => {
        this.deferredPrompt.set(null);
        this.isStandalone.set(true);
      };

      window.addEventListener('beforeinstallprompt', this.beforeInstallPromptListener);
      window.addEventListener('appinstalled', this.appInstalledListener);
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

    if (!isDevMode()) {
      this.startPeriodicUpdateChecks();
    }
  }

  private startPeriodicUpdateChecks(): void {
    void this.pwaUpdateService.checkForUpdate();

    if (!this.visibilityChangeListener) {
      this.visibilityChangeListener = () => {
        if (this.document.visibilityState === 'visible' && this.publicSettings.allowPwa()) {
          void this.pwaUpdateService.checkForUpdate();
        }
      };
      this.document.addEventListener('visibilitychange', this.visibilityChangeListener);
    }

    if (typeof window !== 'undefined' && !this.windowFocusListener) {
      this.windowFocusListener = () => {
        if (this.publicSettings.allowPwa()) {
          void this.pwaUpdateService.checkForUpdate();
        }
      };
      window.addEventListener('focus', this.windowFocusListener);
      window.addEventListener('pageshow', this.windowFocusListener);
    }

    if (typeof window !== 'undefined' && this.updateCheckIntervalId === null) {
      this.updateCheckIntervalId = setInterval(() => {
        if (this.document.visibilityState === 'visible' && this.publicSettings.allowPwa()) {
          void this.pwaUpdateService.checkForUpdate();
        }
      }, this.updateCheckIntervalMs);
    }
  }

  private disablePwa(): void {
    this.removeManifestLink();
    this.clearUpdateCheckInterval();
    this.detachUpdateListeners();

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then(registrations => {
          for (const registration of registrations) {
            registration.unregister();
          }
        })
        .catch(err => this.logger.error('PWA Service Worker unregister failed:', err));
    }

    if (typeof caches !== 'undefined') {
      caches
        .keys()
        .then(keys => {
          for (const key of keys) {
            if (key.startsWith('ngsw:')) {
              caches.delete(key);
            }
          }
        })
        .catch(err => this.logger.error('PWA cache cleanup failed:', err));
    }
  }

  private detachUpdateListeners(): void {
    if (this.visibilityChangeListener) {
      this.document.removeEventListener('visibilitychange', this.visibilityChangeListener);
      this.visibilityChangeListener = null;
    }
    if (this.windowFocusListener && typeof window !== 'undefined') {
      window.removeEventListener('focus', this.windowFocusListener);
      window.removeEventListener('pageshow', this.windowFocusListener);
      this.windowFocusListener = null;
    }
  }

  private detachInstallListeners(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (this.beforeInstallPromptListener) {
      window.removeEventListener('beforeinstallprompt', this.beforeInstallPromptListener);
      this.beforeInstallPromptListener = null;
    }
    if (this.appInstalledListener) {
      window.removeEventListener('appinstalled', this.appInstalledListener);
      this.appInstalledListener = null;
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
