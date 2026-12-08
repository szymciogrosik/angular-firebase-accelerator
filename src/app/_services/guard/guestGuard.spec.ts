import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {signal} from '@angular/core';
import {firstValueFrom, isObservable} from 'rxjs';
import {guestGuard} from './guestGuard';
import {AuthService} from '../auth/auth.service';
import {RedirectionEnum} from '../../../utils/redirection.enum';

describe('guestGuard', () => {
  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = {url: '/login'} as RouterStateSnapshot;

  function setup(isLoadingInit: boolean, isLoggedInInit: boolean) {
    const isLoading = signal(isLoadingInit);
    const isLoggedIn = signal(isLoggedInInit);
    const homeTree = {toString: () => '/'} as unknown as UrlTree;
    const mockRouter = {createUrlTree: vi.fn().mockReturnValue(homeTree)};

    TestBed.configureTestingModule({
      providers: [
        {provide: AuthService, useValue: {isLoading, isLoggedIn}},
        {provide: Router, useValue: mockRouter}
      ]
    });

    return {isLoading, isLoggedIn, mockRouter, homeTree};
  }

  it('should allow access when user is not logged in', () => {
    setup(false, false);
    const result = TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));
    expect(result).toBe(true);
  });

  it('should redirect to HOME when user is already logged in', () => {
    const {mockRouter, homeTree} = setup(false, true);
    const result = TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));
    expect(result).toBe(homeTree);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([RedirectionEnum.HOME]);
  });

  it('should wait for loading to finish before deciding', async () => {
    const {isLoading, isLoggedIn} = setup(true, false);
    const result = TestBed.runInInjectionContext(() => guestGuard(mockRoute, mockState));
    expect(isObservable(result)).toBe(true);
    if (isObservable(result)) {
      const promise = firstValueFrom(result);
      isLoggedIn.set(false);
      isLoading.set(false);
      expect(await promise).toBe(true);
    }
  });
});
