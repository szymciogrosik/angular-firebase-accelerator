import {TestBed} from '@angular/core/testing';
import {ERROR_REPORTER, ErrorReporter, LoggerService} from './logger.service';

describe('LoggerService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('without ERROR_REPORTER', () => {
    let service: LoggerService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [LoggerService]
      });
      service = TestBed.inject(LoggerService);
    });

    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should log debug messages in non-production', () => {
      const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
      service.debug('debug msg', {a: 1});
      expect(debugSpy).toHaveBeenCalledWith('debug msg', {a: 1});
    });

    it('should log info messages in non-production', () => {
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
      service.info('info msg', 42);
      expect(infoSpy).toHaveBeenCalledWith('info msg', 42);
    });

    it('should log warn messages', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      service.warn('warn msg', 'extra');
      expect(warnSpy).toHaveBeenCalledWith('warn msg', 'extra');
    });

    it('should log error messages with and without an error object', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = new Error('boom');

      service.error('failed with error', err);
      expect(errorSpy).toHaveBeenCalledWith('failed with error', err);

      service.error('failed without error');
      expect(errorSpy).toHaveBeenCalledWith('failed without error');
    });
  });

  describe('with ERROR_REPORTER', () => {
    let service: LoggerService;
    let mockReporter: ErrorReporter;

    beforeEach(() => {
      mockReporter = {
        captureException: vi.fn()
      };

      TestBed.configureTestingModule({
        providers: [LoggerService, {provide: ERROR_REPORTER, useValue: mockReporter}]
      });
      service = TestBed.inject(LoggerService);
    });

    it('should forward error and context to ERROR_REPORTER', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = new Error('network down');

      service.error('Request failed', err, {endpoint: '/api/users'});

      expect(mockReporter.captureException).toHaveBeenCalledWith(err, {
        message: 'Request failed',
        endpoint: '/api/users'
      });
    });

    it('should create an Error from message when error argument is omitted', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      service.error('Something went wrong', undefined, {feature: 'auth'});

      expect(mockReporter.captureException).toHaveBeenCalledTimes(1);
      const [capturedError, capturedContext] = (mockReporter.captureException as ReturnType<typeof vi.fn>).mock
        .calls[0];
      expect(capturedError).toBeInstanceOf(Error);
      expect((capturedError as Error).message).toBe('Something went wrong');
      expect(capturedContext).toEqual({
        message: 'Something went wrong',
        feature: 'auth'
      });
    });
  });
});
