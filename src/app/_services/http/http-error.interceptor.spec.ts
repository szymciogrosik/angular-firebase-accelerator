import type {Mock} from 'vitest';
import {TestBed} from '@angular/core/testing';
import {HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {httpErrorInterceptor} from './http-error.interceptor';
import {SnackbarService} from '../util/snackbar.service';
import {CustomTranslateService} from '../translate/custom-translate.service';

describe('httpErrorInterceptor', () => {
  let httpClient: HttpClient;
  let httpTestingController: HttpTestingController;
  let snackbarSpy: any;
  let translateSpy: any;
  let consoleErrorSpy: Mock;

  beforeEach(() => {
    snackbarSpy = {
      error: vi.fn().mockName('SnackbarService.error'),
      openShortSnackBar: vi.fn().mockName('SnackbarService.openShortSnackBar')
    };
    translateSpy = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    translateSpy.get.mockImplementation((key: string) => key);
    consoleErrorSpy = vi.spyOn(console, 'error');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([httpErrorInterceptor])),
        provideHttpClientTesting(),
        {provide: SnackbarService, useValue: snackbarSpy},
        {provide: CustomTranslateService, useValue: translateSpy}
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should notify with error.network on status 0 and rethrow', () => {
    let caughtError: HttpErrorResponse | undefined;

    httpClient.get('/api/test').subscribe({
      error: err => (caughtError = err)
    });

    const req = httpTestingController.expectOne('/api/test');
    req.error(new ProgressEvent('error'), {status: 0, statusText: 'Unknown Error'});

    expect(caughtError).toBeDefined();
    expect(caughtError?.status).toBe(0);
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(translateSpy.get).toHaveBeenCalledWith('error.network');
    expect(snackbarSpy.error).toHaveBeenCalledWith('error.network');
  });

  it('should notify with error.server on 5xx error and rethrow', () => {
    let caughtError: HttpErrorResponse | undefined;

    httpClient.get('/api/test').subscribe({
      error: err => (caughtError = err)
    });

    const req = httpTestingController.expectOne('/api/test');
    req.flush('Internal Server Error', {status: 500, statusText: 'Server Error'});

    expect(caughtError).toBeDefined();
    expect(caughtError?.status).toBe(500);
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(translateSpy.get).toHaveBeenCalledWith('error.server');
    expect(snackbarSpy.error).toHaveBeenCalledWith('error.server');
  });

  it('should log and rethrow 4xx errors without showing snackbar', () => {
    let caughtError: HttpErrorResponse | undefined;

    httpClient.get('/api/test').subscribe({
      error: err => (caughtError = err)
    });

    const req = httpTestingController.expectOne('/api/test');
    req.flush('Not Found', {status: 404, statusText: 'Not Found'});

    expect(caughtError).toBeDefined();
    expect(caughtError?.status).toBe(404);
    expect(consoleErrorSpy).toHaveBeenCalled();
    expect(snackbarSpy.error).not.toHaveBeenCalled();
  });
});
