import {provideZonelessChangeDetection} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {LoggerService} from '../logger/logger.service';
import {AnalyticsConsentService} from './analytics-consent.service';

describe('AnalyticsConsentService', () => {
  let service: AnalyticsConsentService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        AnalyticsConsentService,
        {provide: LoggerService, useValue: {warn: vi.fn(), error: vi.fn(), debug: vi.fn(), info: vi.fn()}}
      ]
    });
    service = TestBed.inject(AnalyticsConsentService);
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it('should be created with null consent when storage is empty', () => {
    expect(service).toBeTruthy();
    expect(service.consent()).toBeNull();
    expect(service.bannerVisible()).toBe(false);
  });

  it('should show banner after timeout when initBanner is called without stored consent', () => {
    vi.useFakeTimers();
    service.initBanner();
    expect(service.bannerVisible()).toBe(false);

    vi.advanceTimersByTime(800);
    expect(service.bannerVisible()).toBe(true);
  });

  it('should store "all" and hide banner on accept()', () => {
    service.openPreferences();
    expect(service.bannerVisible()).toBe(true);

    service.accept();
    expect(service.consent()).toBe('all');
    expect(service.bannerVisible()).toBe(false);
    expect(localStorage.getItem('cookie_consent')).toBe('all');
  });

  it('should store "essential" and hide banner on reject()', () => {
    service.openPreferences();
    service.reject();

    expect(service.consent()).toBe('essential');
    expect(service.bannerVisible()).toBe(false);
    expect(localStorage.getItem('cookie_consent')).toBe('essential');
  });
});
