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
});
