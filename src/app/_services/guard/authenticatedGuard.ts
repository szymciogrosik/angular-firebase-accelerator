import {CanActivateFn, Router} from '@angular/router';
import {inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {filter, map, take} from 'rxjs';
import {AuthService} from '../auth/auth.service';
import {RedirectionEnum} from '../../../utils/redirection.enum';

export const authenticatedGuard: CanActivateFn = (_route, state) => {
  const authService: AuthService = inject(AuthService);
  const router: Router = inject(Router);
  const loginTree = () =>
    state?.url && state.url !== '/'
      ? router.createUrlTree([RedirectionEnum.LOGIN], {queryParams: {returnUrl: state.url}})
      : router.createUrlTree([RedirectionEnum.LOGIN]);

  if (!authService.isLoading()) {
    return authService.isLoggedIn() ? true : loginTree();
  }

  return toObservable(authService.isLoading).pipe(
    filter(loading => !loading),
    take(1),
    map(() => (authService.isLoggedIn() ? true : loginTree()))
  );
};
