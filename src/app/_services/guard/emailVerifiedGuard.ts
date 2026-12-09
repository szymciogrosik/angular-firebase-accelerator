import {CanActivateFn, Router} from '@angular/router';
import {computed, inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {filter, map, take} from 'rxjs';
import {AuthService} from '../auth/auth.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {RedirectionEnum} from '../../../utils/redirection.enum';

export const emailVerifiedGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const publicSettingsFacade = inject(PublicSettingsFacade);
  const router = inject(Router);

  const isReady = computed(() => !authService.isLoading() && publicSettingsFacade.settings() !== undefined);

  const checkAccess = () => {
    if (!publicSettingsFacade.requireEmailVerification()) {
      return true;
    }
    return authService.isEmailVerified() ? true : router.createUrlTree([RedirectionEnum.PROFILE]);
  };

  if (isReady()) {
    return checkAccess();
  }

  return toObservable(isReady).pipe(
    filter(ready => ready),
    take(1),
    map(() => checkAccess())
  );
};
