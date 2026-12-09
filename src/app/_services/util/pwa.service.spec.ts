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
            openForeverSnackBar: vi.fn()
          }
        },
        {
          provide: DialogService,
          useValue: {
            openConfirmDialogWithData: vi.fn()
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
      addEventListener: vi.fn().mockImplementation((type: string, cb: (event: MessageEvent) => void) => {
        if (type === 'message') {
          messageListener = cb;
        }
      }),
      removeEventListener: vi.fn()
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockSwContainer,
      configurable: true
    });

    try {
      const postMessageSpy = vi.fn();
      const mockRegistration = {
        active: {postMessage: postMessageSpy},
        waiting: null,
        installing: null,
        addEventListener: vi.fn(),
        update: vi.fn().mockReturnValue(Promise.resolve())
      } as unknown as ServiceWorkerRegistration;

      (
        service as unknown as {
          watchForUpdates: (reg: ServiceWorkerRegistration) => void;
        }
      ).watchForUpdates(mockRegistration);

      expect(postMessageSpy).toHaveBeenCalledWith({action: 'CHECK_FOR_UPDATES'});
      expect(messageListener).toBeDefined();

      messageListener!({data: {type: 'VERSION_READY'}} as MessageEvent);
      messageListener!({data: {type: 'VERSION_READY'}} as MessageEvent);

      expect(snackbarService.openForeverSnackBar).toHaveBeenCalledTimes(1);
    } finally {
      TestBed.resetTestingModule();
      if (originalServiceWorker === undefined) {
        delete (navigator as unknown as {serviceWorker?: ServiceWorkerContainer}).serviceWorker;
      } else {
        Object.defineProperty(navigator, 'serviceWorker', {
          value: originalServiceWorker,
          configurable: true
        });
      }
    }
  });

  it('should periodically check for updates while visible and stop when PWA is disabled', () => {
    vi.useFakeTimers();
    const originalServiceWorker = navigator.serviceWorker;
    const mockSwContainer = {
      controller: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      getRegistrations: vi.fn().mockReturnValue(Promise.resolve([]))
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

      const postMessageSpy = vi.fn();
      const mockRegistration = {
        active: {postMessage: postMessageSpy},
        waiting: null,
        installing: null,
        addEventListener: vi.fn(),
        update: vi.fn().mockReturnValue(Promise.resolve())
      } as unknown as ServiceWorkerRegistration;

      (
        service as unknown as {
          watchForUpdates: (reg: ServiceWorkerRegistration) => void;
        }
      ).watchForUpdates(mockRegistration);
      expect(postMessageSpy).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(15 * 60 * 1000);
      expect(postMessageSpy).toHaveBeenCalledTimes(2);

      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: false
      });
      TestBed.flushEffects();

      vi.advanceTimersByTime(15 * 60 * 1000);
      expect(postMessageSpy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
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
    expect(service.canShowInstallButton()).toBe(false);

    const promptEvent = new Event('beforeinstallprompt');
    window.dispatchEvent(promptEvent);
    expect(service.canShowInstallButton()).toBe(true);

    window.dispatchEvent(new Event('appinstalled'));
    expect(service.canShowInstallButton()).toBe(false);
  });

  it('should detach service worker and visibilitychange listeners on disablePwa()', () => {
    const originalServiceWorker = navigator.serviceWorker;
    const removeSwListenerSpy = vi.fn();
    const mockSwContainer = {
      controller: null,
      addEventListener: vi.fn(),
      removeEventListener: removeSwListenerSpy,
      getRegistrations: vi.fn().mockReturnValue(Promise.resolve([]))
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockSwContainer,
      configurable: true
    });

    const removeDocListenerSpy = vi.spyOn(doc, 'removeEventListener');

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

      const mockRegistration = {
        active: {postMessage: vi.fn()},
        waiting: null,
        installing: null,
        addEventListener: vi.fn(),
        update: vi.fn().mockReturnValue(Promise.resolve())
      } as unknown as ServiceWorkerRegistration;

      (service as unknown as {watchForUpdates: (reg: ServiceWorkerRegistration) => void}).watchForUpdates(
        mockRegistration
      );

      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: false
      });
      TestBed.flushEffects();

      expect(removeSwListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));
      expect(removeDocListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    } finally {
      removeDocListenerSpy.mockRestore();
      Object.defineProperty(navigator, 'serviceWorker', {
        value: originalServiceWorker,
        configurable: true
      });
    }
  });

  it('should post ACTIVATE_UPDATE and reload once on controllerchange in activateUpdate()', () => {
    vi.useFakeTimers();
    const originalServiceWorker = navigator.serviceWorker;
    let controllerChangeCb: (() => void) | undefined;
    const postMessageSpy = vi.fn();
    const mockSwContainer = {
      controller: {postMessage: postMessageSpy},
      addEventListener: vi.fn().mockImplementation((type: string, cb: () => void) => {
        if (type === 'controllerchange') {
          controllerChangeCb = cb;
        }
      }),
      removeEventListener: vi.fn()
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockSwContainer,
      configurable: true
    });

    const reloadSpy = vi.fn();
    const mockDoc = {
      head: doc.head,
      visibilityState: 'visible',
      createElement: doc.createElement.bind(doc),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      location: {reload: reloadSpy}
    };

    try {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          PwaService,
          {provide: DOCUMENT, useValue: mockDoc},
          {
            provide: PublicSettingsFacade,
            useValue: {
              settings: settingsSignal,
              allowPwa: () => settingsSignal()?.allowPwa ?? false
            }
          },
          {provide: SnackbarService, useValue: {openForeverSnackBar: vi.fn()}},
          {provide: DialogService, useValue: {openConfirmDialogWithData: vi.fn()}},
          {provide: CustomTranslateService, useValue: {get: (key: string) => key}}
        ]
      });

      const service = TestBed.inject(PwaService);
      (service as unknown as {activateUpdate: () => void}).activateUpdate();

      expect(postMessageSpy).toHaveBeenCalledWith({action: 'ACTIVATE_UPDATE'});
      expect(controllerChangeCb).toBeDefined();

      controllerChangeCb!();
      expect(reloadSpy).toHaveBeenCalledTimes(1);

      // Fallback timer should not trigger a second reload
      vi.advanceTimersByTime(2000);
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      TestBed.resetTestingModule();
      vi.useRealTimers();
      if (originalServiceWorker === undefined) {
        delete (navigator as unknown as {serviceWorker?: ServiceWorkerContainer}).serviceWorker;
      } else {
        Object.defineProperty(navigator, 'serviceWorker', {
          value: originalServiceWorker,
          configurable: true
        });
      }
    }
  });
});
