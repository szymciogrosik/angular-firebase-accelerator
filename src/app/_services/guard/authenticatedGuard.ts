import {CanActivateFn, Router} from '@angular/router';
import {inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {filter, map, take} from 'rxjs';
import {AuthService} from '../auth/auth.service';
import {RedirectionEnum} from '../../../utils/redirection.enum';

export const authenticatedGuard: CanActivateFn = () => {
  const authService: AuthService = inject(AuthService);
  const router: Router = inject(Router);

  if (!authService.isLoading()) {
    return authService.isLoggedIn() ? true : router.createUrlTree([RedirectionEnum.LOGIN]);
  }

  return toObservable(authService.isLoading).pipe(
    filter(loading => !loading),
    take(1),
    map(() => (authService.isLoggedIn() ? true : router.createUrlTree([RedirectionEnum.LOGIN])))
  );
};
