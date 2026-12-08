import {DOCUMENT} from '@angular/common';
import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {PwaService} from './pwa.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {PublicSettings} from '../../_models/settings/public-settings';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from './dialog.service';
import {SnackbarService} from './snackbar.service';

describe('PwaService', () => {
  let settingsSignal = signal<PublicSettings | null | undefined>(undefined);
  let doc: Document;

  beforeEach(() => {
    settingsSignal = signal<PublicSettings | null | undefined>(undefined);

    TestBed.configureTestingModule({
      providers: [
        PwaService,
        {
          provide: PublicSettingsFacade,
          useValue: {
            settings: settingsSignal,
            allowPwa: () => settingsSignal()?.allowPwa ?? false
          }
        },
        {
          provide: SnackbarService,
          useValue: {
            openForeverSnackBar: jasmine.createSpy('openForeverSnackBar')
          }
        },
        {
          provide: DialogService,
          useValue: {
            openConfirmDialogWithData: jasmine.createSpy('openConfirmDialogWithData')
          }
        },
        {
          provide: CustomTranslateService,
          useValue: {
            get: (key: string) => key
          }
        }
      ]
    });

    doc = TestBed.inject(DOCUMENT);
    doc.head.querySelector('link[rel="manifest"]')?.remove();
  });

  afterEach(() => {
    doc.head.querySelector('link[rel="manifest"]')?.remove();
  });

  it('should attach manifest link when allowPwa is true and remove it when false', () => {
    TestBed.inject(PwaService);

    settingsSignal.set({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: true
    });
    TestBed.flushEffects();

    const manifestLink = doc.head.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    expect(manifestLink).toBeTruthy();
    expect(manifestLink?.getAttribute('href')).toBe('manifest.webmanifest');

    settingsSignal.set({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: false
    });
    TestBed.flushEffects();

    expect(doc.head.querySelector('link[rel="manifest"]')).toBeNull();
  });

  it('should check for ngsw updates and show snackbar once on VERSION_READY message', () => {
    const service = TestBed.inject(PwaService);
    const snackbarService = TestBed.inject(SnackbarService);

    let messageListener: ((event: MessageEvent) => void) | undefined;
    const originalServiceWorker = navigator.serviceWorker;
    const mockSwContainer = {
      controller: null,
      addEventListener: jasmine.createSpy('addEventListener').and.callFake((type: string, cb: (event: MessageEvent) => void) => {
        if (type === 'message') {
          messageListener = cb;
        }
      })
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockSwContainer,
      configurable: true
    });

    try {
      const postMessageSpy = jasmine.createSpy('postMessage');
      const mockRegistration = {
        active: {postMessage: postMessageSpy},
        waiting: null,
        installing: null,
        addEventListener: jasmine.createSpy('addEventListener'),
        update: jasmine.createSpy('update').and.returnValue(Promise.resolve())
      } as unknown as ServiceWorkerRegistration;

      (service as unknown as {watchForUpdates: (reg: ServiceWorkerRegistration) => void}).watchForUpdates(mockRegistration);

      expect(postMessageSpy).toHaveBeenCalledWith({action: 'CHECK_FOR_UPDATES'});
      expect(messageListener).toBeDefined();

      messageListener!({data: {type: 'VERSION_READY'}} as MessageEvent);
      messageListener!({data: {type: 'VERSION_READY'}} as MessageEvent);

      expect(snackbarService.openForeverSnackBar).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, 'serviceWorker', {
        value: originalServiceWorker,
        configurable: true
      });
    }
  });

  it('should periodically check for updates while visible and stop when PWA is disabled', () => {
    jasmine.clock().install();
    const originalServiceWorker = navigator.serviceWorker;
    const mockSwContainer = {
      controller: null,
      addEventListener: jasmine.createSpy('addEventListener'),
      getRegistrations: jasmine.createSpy('getRegistrations').and.returnValue(Promise.resolve([]))
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockSwContainer,
      configurable: true
    });

    try {
      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: true
      });
      const service = TestBed.inject(PwaService);
      TestBed.flushEffects();

      const postMessageSpy = jasmine.createSpy('postMessage');
      const mockRegistration = {
        active: {postMessage: postMessageSpy},
        waiting: null,
        installing: null,
        addEventListener: jasmine.createSpy('addEventListener'),
        update: jasmine.createSpy('update').and.returnValue(Promise.resolve())
      } as unknown as ServiceWorkerRegistration;

      (service as unknown as {watchForUpdates: (reg: ServiceWorkerRegistration) => void}).watchForUpdates(mockRegistration);
      expect(postMessageSpy).toHaveBeenCalledTimes(1);

      jasmine.clock().tick(15 * 60 * 1000);
      expect(postMessageSpy).toHaveBeenCalledTimes(2);

      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: false
      });
      TestBed.flushEffects();

      jasmine.clock().tick(15 * 60 * 1000);
      expect(postMessageSpy).toHaveBeenCalledTimes(2);
    } finally {
      jasmine.clock().uninstall();
      Object.defineProperty(navigator, 'serviceWorker', {
        value: originalServiceWorker,
        configurable: true
      });
    }
  });

  it('should show install button on desktop when beforeinstallprompt fires and hide it after appinstalled', () => {
    settingsSignal.set({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: true
    });

    const service = TestBed.inject(PwaService);
    expect(service.canShowInstallButton()).toBeFalse();

    const promptEvent = new Event('beforeinstallprompt');
    window.dispatchEvent(promptEvent);
    expect(service.canShowInstallButton()).toBeTrue();

    window.dispatchEvent(new Event('appinstalled'));
    expect(service.canShowInstallButton()).toBeFalse();
  });
});
