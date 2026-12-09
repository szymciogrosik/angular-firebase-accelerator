import {DOCUMENT} from '@angular/common';
import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {PwaService} from './pwa.service';
import {PwaUpdateService} from './pwa-update.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {PublicSettings} from '../../_models/settings/public-settings';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from './dialog.service';
import {LoggerService} from '../logger/logger.service';

describe('PwaService', () => {
  let settingsSignal = signal<PublicSettings | null | undefined>(undefined);
  let doc: Document;
  let pwaUpdateMock: {checkForUpdate: ReturnType<typeof vi.fn>};

  beforeEach(() => {
    settingsSignal = signal<PublicSettings | null | undefined>(undefined);
    pwaUpdateMock = {checkForUpdate: vi.fn().mockResolvedValue(false)};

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
          provide: PwaUpdateService,
          useValue: pwaUpdateMock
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
        },
        {
          provide: LoggerService,
          useValue: {
            error: vi.fn(),
            warn: vi.fn(),
            info: vi.fn(),
            debug: vi.fn()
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

  it('should periodically delegate update checks to PwaUpdateService and stop when PWA is disabled', () => {
    vi.useFakeTimers();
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

      (service as unknown as {startPeriodicUpdateChecks: () => void}).startPeriodicUpdateChecks();
      expect(pwaUpdateMock.checkForUpdate).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(15 * 60 * 1000);
      expect(pwaUpdateMock.checkForUpdate).toHaveBeenCalledTimes(2);

      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: false
      });
      TestBed.flushEffects();

      vi.advanceTimersByTime(15 * 60 * 1000);
      expect(pwaUpdateMock.checkForUpdate).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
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

  it('should remove beforeinstallprompt and appinstalled listeners on destroy', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    TestBed.inject(PwaService);

    TestBed.resetTestingModule();

    expect(removeSpy).toHaveBeenCalledWith('beforeinstallprompt', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('appinstalled', expect.any(Function));
    removeSpy.mockRestore();
  });

  it('should detach visibilitychange listener on disablePwa()', () => {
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

      (service as unknown as {startPeriodicUpdateChecks: () => void}).startPeriodicUpdateChecks();

      settingsSignal.set({
        id: 'general',
        allowForRegistering: true,
        allowForProfilePictureChange: true,
        allowDarkMode: true,
        allowPwa: false
      });
      TestBed.flushEffects();

      expect(removeDocListenerSpy).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    } finally {
      removeDocListenerSpy.mockRestore();
    }
  });
});
