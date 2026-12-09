import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, Router} from '@angular/router';
import {firstValueFrom, isObservable} from 'rxjs';
import {emailVerifiedGuard} from './emailVerifiedGuard';
import {AuthService} from '../auth/auth.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {PublicSettings} from '../../_models/settings/public-settings';
import {RedirectionEnum} from '../../../utils/redirection.enum';

describe('emailVerifiedGuard', () => {
  let mockAuthService: {
    isLoading: ReturnType<typeof signal<boolean>>;
    isEmailVerified: ReturnType<typeof signal<boolean>>;
  };
  let settingsSignal: ReturnType<typeof signal<PublicSettings | null | undefined>>;
  let mockPublicSettingsFacade: {
    settings: ReturnType<typeof signal<PublicSettings | null | undefined>>;
    requireEmailVerification: () => boolean;
  };
  let mockRouter: {
    createUrlTree: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockAuthService = {
      isLoading: signal(false),
      isEmailVerified: signal(false)
    };
    settingsSignal = signal<PublicSettings | null | undefined>({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: false,
      requireEmailVerification: true,
      maintenanceMode: false
    });
    mockPublicSettingsFacade = {
      settings: settingsSignal,
      requireEmailVerification: () => settingsSignal()?.requireEmailVerification ?? false
    };
    mockRouter = {
      createUrlTree: vi
        .fn()
        .mockName('Router.createUrlTree')
        .mockReturnValue({} as any)
    };

    TestBed.configureTestingModule({
      providers: [
        {provide: AuthService, useValue: mockAuthService},
        {provide: PublicSettingsFacade, useValue: mockPublicSettingsFacade},
        {provide: Router, useValue: mockRouter}
      ]
    });
  });

  it('should allow navigation when requireEmailVerification is true and user email is verified', () => {
    mockAuthService.isEmailVerified.set(true);

    const result = TestBed.runInInjectionContext(() => emailVerifiedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).toBe(true);
    expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
  });

  it('should redirect to PROFILE when requireEmailVerification is true and user email is unverified', () => {
    mockAuthService.isEmailVerified.set(false);

    const result = TestBed.runInInjectionContext(() => emailVerifiedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).not.toBe(true);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([RedirectionEnum.PROFILE]);
  });

  it('should allow navigation when requireEmailVerification is false even if user email is unverified', () => {
    settingsSignal.set({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: false,
      requireEmailVerification: false,
      maintenanceMode: false
    });
    mockAuthService.isEmailVerified.set(false);

    const result = TestBed.runInInjectionContext(() => emailVerifiedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).toBe(true);
    expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
  });

  it('should redirect unauthenticated user (isEmailVerified false) to PROFILE when requireEmailVerification is true', () => {
    mockAuthService.isEmailVerified.set(false);

    const result = TestBed.runInInjectionContext(() => emailVerifiedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).not.toBe(true);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([RedirectionEnum.PROFILE]);
  });

  it('should wait for auth loading and settings to be ready before deciding', async () => {
    mockAuthService.isLoading.set(true);
    settingsSignal.set(undefined);
    mockAuthService.isEmailVerified.set(true);

    const result$ = TestBed.runInInjectionContext(() => emailVerifiedGuard({} as ActivatedRouteSnapshot, {} as any));
    expect(isObservable(result$)).toBe(true);

    const promise = firstValueFrom(result$ as any);
    mockAuthService.isLoading.set(false);
    settingsSignal.set({
      id: 'general',
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: true,
      allowPwa: false,
      requireEmailVerification: true,
      maintenanceMode: false
    });
    TestBed.flushEffects();

    expect(await promise).toBe(true);
  });
});
