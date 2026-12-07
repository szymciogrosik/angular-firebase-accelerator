import {CanActivateFn, Router} from '@angular/router';
import {inject} from '@angular/core';
import {from} from 'rxjs';
import {map} from 'rxjs/operators';
import {AccessRoleService} from '../auth/access-role.service';
import {AccessRole} from '../../_models/user/access-role';
import {RedirectionEnum} from '../../../utils/redirection.enum';

export function adminRoleGuard(roles: AccessRole[]): CanActivateFn {
  return () => {
    const accessRoleService = inject(AccessRoleService);
    const router = inject(Router);

    return from(
      Promise.all(roles.map(role => accessRoleService.isAuthorized(role)))
    ).pipe(
      map(results => {
        if (results.some(Boolean)) {
          return true;
        }
        router.navigate([RedirectionEnum.HOME]);
        return false;
      })
    );
  };
}
