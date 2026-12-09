import type {Mock} from 'vitest';
import {DOCUMENT} from '@angular/common';
import {TestBed} from '@angular/core/testing';
import {GlobalErrorHandler} from './global-error-handler';
import {SnackbarService} from '../util/snackbar.service';
import {CustomTranslateService} from '../translate/custom-translate.service';

describe('GlobalErrorHandler', () => {
  let handler: GlobalErrorHandler;
  let snackbarSpy: any;
  let translateSpy: any;
  let consoleErrorSpy: Mock;
  let reloadSpy: Mock;

  beforeEach(() => {
    sessionStorage.clear();
    snackbarSpy = {
      error: vi.fn().mockName('SnackbarService.error'),
      openShortSnackBar: vi.fn().mockName('SnackbarService.openShortSnackBar')
    };
    translateSpy = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    translateSpy.get.mockReturnValue('Unexpected error occurred');
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    consoleErrorSpy.mockClear();
    reloadSpy = vi.fn().mockName('location.reload');

    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        {provide: SnackbarService, useValue: snackbarSpy},
        {provide: CustomTranslateService, useValue: translateSpy},
        {provide: DOCUMENT, useValue: {location: {reload: reloadSpy}}}
      ]
    });

    handler = TestBed.inject(GlobalErrorHandler);
  });

  it('should log error to console and show translated snackbar', () => {
    const error = new Error('Boom');
    handler.handleError(error);

    expect(consoleErrorSpy).toHaveBeenCalledWith('Unhandled error:', error);
    expect(translateSpy.get).toHaveBeenCalledWith('error.unexpected');
    expect(snackbarSpy.error).toHaveBeenCalledWith('Unexpected error occurred');
  });

  it('should throttle snackbar notifications within 5 seconds', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(10000);
      handler.handleError(new Error('First'));
      vi.setSystemTime(12000);
      handler.handleError(new Error('Second'));
      expect(snackbarSpy.error).toHaveBeenCalledTimes(1);

      vi.setSystemTime(16000);
      handler.handleError(new Error('Third'));
      expect(snackbarSpy.error).toHaveBeenCalledTimes(2);
      expect(consoleErrorSpy).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should reload once on ChunkLoadError and fall back to snackbar on second attempt', () => {
    const chunkError = new Error('Failed to fetch dynamically imported module: /chunk-ABC.js');

    handler.handleError(chunkError);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(snackbarSpy.error).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('app_chunk_reload_attempted')).toBe('true');

    // Second occurrence in same session must NOT reload again
    handler.handleError(chunkError);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(snackbarSpy.error).toHaveBeenCalledTimes(1);
  });
});
