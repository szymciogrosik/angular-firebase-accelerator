import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, Router} from '@angular/router';
import {firstValueFrom, isObservable} from 'rxjs';
import {authenticatedGuard} from './authenticatedGuard';
import {AuthService} from '../auth/auth.service';
import {RedirectionEnum} from '../../../utils/redirection.enum';

describe('authenticatedGuard', () => {
  let mockAuthService: any;
  let mockRouter: any;

  beforeEach(() => {
    mockAuthService = {
      isLoading: signal(false),
      isLoggedIn: signal(false)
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
        {provide: Router, useValue: mockRouter}
      ]
    });
  });

  it('should allow navigation when user is authenticated', () => {
    mockAuthService.isLoggedIn.set(true);

    const result = TestBed.runInInjectionContext(() => authenticatedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).toBe(true);
    expect(mockRouter.createUrlTree).not.toHaveBeenCalled();
  });

  it('should redirect to LOGIN when user is not authenticated', () => {
    mockAuthService.isLoggedIn.set(false);

    const result = TestBed.runInInjectionContext(() => authenticatedGuard({} as ActivatedRouteSnapshot, {} as any));

    expect(result).not.toBe(true);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([RedirectionEnum.LOGIN]);
  });

  it('should wait for auth loading to finish before deciding', async () => {
    mockAuthService.isLoading.set(true);
    mockAuthService.isLoggedIn.set(true);

    const result$ = TestBed.runInInjectionContext(() => authenticatedGuard({} as ActivatedRouteSnapshot, {} as any));
    expect(isObservable(result$)).toBe(true);

    const promise = firstValueFrom(result$ as any);
    mockAuthService.isLoading.set(false);
    TestBed.flushEffects();

    expect(await promise).toBe(true);
  });
});
