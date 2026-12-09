import {TestBed} from '@angular/core/testing';
import {ThemeService} from './theme.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {signal} from '@angular/core';
import {firstValueFrom} from 'rxjs';

describe('ThemeService', () => {
  let service: ThemeService;
  let settingsSignal: any;

  beforeEach(() => {
    settingsSignal = signal<any>({allowDarkMode: true});
    const mockFacade = {
      settings: settingsSignal
    };

    localStorage.clear();
    document.body.classList.remove('dark-theme');

    TestBed.configureTestingModule({
      providers: [ThemeService, {provide: PublicSettingsFacade, useValue: mockFacade}]
    });

    service = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    localStorage.clear();
    document.body.classList.remove('dark-theme');
  });

  it('should be created and start without dark-theme class', () => {
    expect(service).toBeTruthy();
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });

  it('should toggle theme when allowDarkMode is true', async () => {
    TestBed.flushEffects();

    expect(service.allowDarkMode()).toBe(true);
    expect(service.isDarkTheme()).toBe(false);

    service.toggleTheme();
    TestBed.flushEffects();
    expect(service.isDarkTheme()).toBe(true);
    expect(await firstValueFrom(service.isDarkTheme$)).toBe(true);
    expect(document.body.classList.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('app-theme')).toBe('true');

    service.toggleTheme();
    TestBed.flushEffects();
    expect(service.isDarkTheme()).toBe(false);
    expect(await firstValueFrom(service.isDarkTheme$)).toBe(false);
    expect(document.body.classList.contains('dark-theme')).toBe(false);
    expect(localStorage.getItem('app-theme')).toBe('false');
  });

  it('should not toggle theme when allowDarkMode is false', async () => {
    settingsSignal.set({allowDarkMode: false});
    TestBed.flushEffects();

    expect(service.allowDarkMode()).toBe(false);
    service.toggleTheme();
    expect(service.isDarkTheme()).toBe(false);
    expect(await firstValueFrom(service.isDarkTheme$)).toBe(false);
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });

  it('should default to light mode even when system prefers dark and no manual preference is saved', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      })
    });

    TestBed.resetTestingModule();
    settingsSignal = signal<any>({allowDarkMode: true});
    TestBed.configureTestingModule({
      providers: [ThemeService, {provide: PublicSettingsFacade, useValue: {settings: settingsSignal}}]
    });

    const freshService = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(freshService.isDarkTheme()).toBe(false);
    expect(await firstValueFrom(freshService.isDarkTheme$)).toBe(false);
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });

  it('should restore saved dark theme preference from localStorage when allowDarkMode is true', async () => {
    localStorage.setItem('app-theme', 'true');

    TestBed.resetTestingModule();
    settingsSignal = signal<any>({allowDarkMode: true});
    TestBed.configureTestingModule({
      providers: [ThemeService, {provide: PublicSettingsFacade, useValue: {settings: settingsSignal}}]
    });

    const restoredService = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(restoredService.isDarkTheme()).toBe(true);
    expect(await firstValueFrom(restoredService.isDarkTheme$)).toBe(true);
    expect(document.body.classList.contains('dark-theme')).toBe(true);
  });
});
