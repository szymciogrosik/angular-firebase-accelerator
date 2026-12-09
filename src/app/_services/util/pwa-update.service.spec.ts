import {DOCUMENT} from '@angular/common';
import {provideZonelessChangeDetection} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {SwUpdate, UnrecoverableStateEvent, VersionEvent} from '@angular/service-worker';
import {Subject} from 'rxjs';
import {LoggerService} from '../logger/logger.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {PwaUpdateService} from './pwa-update.service';
import {SnackbarService} from './snackbar.service';

describe('PwaUpdateService', () => {
  let service: PwaUpdateService;
  let versionUpdates$: Subject<VersionEvent>;
  let unrecoverable$: Subject<UnrecoverableStateEvent>;
  let swUpdateMock: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    unrecoverable: Subject<UnrecoverableStateEvent>;
    checkForUpdate: ReturnType<typeof vi.fn>;
    activateUpdate: ReturnType<typeof vi.fn>;
  };
  let snackbarMock: {openForeverSnackBar: ReturnType<typeof vi.fn>};
  let translateMock: {get: ReturnType<typeof vi.fn>};
  let loggerMock: {error: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn>};
  let reloadMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    versionUpdates$ = new Subject<VersionEvent>();
    unrecoverable$ = new Subject<UnrecoverableStateEvent>();
    swUpdateMock = {
      isEnabled: true,
      versionUpdates: versionUpdates$,
      unrecoverable: unrecoverable$,
      checkForUpdate: vi.fn().mockResolvedValue(true),
      activateUpdate: vi.fn().mockResolvedValue(true)
    };
    snackbarMock = {openForeverSnackBar: vi.fn()};
    translateMock = {get: vi.fn((key: string) => key)};
    loggerMock = {error: vi.fn(), warn: vi.fn()};
    reloadMock = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        PwaUpdateService,
        {provide: SwUpdate, useValue: swUpdateMock},
        {provide: SnackbarService, useValue: snackbarMock},
        {provide: CustomTranslateService, useValue: translateMock},
        {provide: LoggerService, useValue: loggerMock},
        {provide: DOCUMENT, useValue: {location: {reload: reloadMock}}}
      ]
    });

    service = TestBed.inject(PwaUpdateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should prompt for update when VERSION_READY event is emitted', () => {
    service.init();

    versionUpdates$.next({
      type: 'VERSION_READY',
      currentVersion: {hash: 'v1'},
      latestVersion: {hash: 'v2'}
    });

    expect(snackbarMock.openForeverSnackBar).toHaveBeenCalledWith(
      'pwa.updateAvailable',
      'pwa.refreshAction',
      expect.any(Function)
    );
  });

  it('should ignore non-VERSION_READY events', () => {
    service.init();

    versionUpdates$.next({
      type: 'VERSION_DETECTED',
      version: {hash: 'v2'}
    });

    expect(snackbarMock.openForeverSnackBar).not.toHaveBeenCalled();
  });

  it('should log error and prompt for update on unrecoverable state', () => {
    service.init();

    unrecoverable$.next({type: 'UNRECOVERABLE_STATE', reason: 'hash mismatch'});

    expect(loggerMock.error).toHaveBeenCalledWith('Service worker unrecoverable state:', 'hash mismatch');
    expect(snackbarMock.openForeverSnackBar).toHaveBeenCalledTimes(1);
  });

  it('should activate update and reload document', async () => {
    await service.activateUpdate();

    expect(swUpdateMock.activateUpdate).toHaveBeenCalledTimes(1);
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('should still reload document if activateUpdate throws', async () => {
    swUpdateMock.activateUpdate.mockRejectedValueOnce(new Error('activate failed'));

    await service.activateUpdate();

    expect(loggerMock.warn).toHaveBeenCalled();
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('should return false when checkForUpdate fails', async () => {
    swUpdateMock.checkForUpdate.mockRejectedValueOnce(new Error('network error'));

    const result = await service.checkForUpdate();

    expect(result).toBe(false);
    expect(loggerMock.warn).toHaveBeenCalled();
  });
});
