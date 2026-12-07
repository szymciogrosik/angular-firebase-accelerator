import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, Router, RouterStateSnapshot} from '@angular/router';
import {firstValueFrom, isObservable} from 'rxjs';
import {adminRoleGuard} from './adminRoleGuard';
import {AccessRoleService} from '../auth/access-role.service';
import {AccessRole} from '../../_models/user/access-role';
import {RedirectionEnum} from '../../../utils/redirection.enum';

describe('adminRoleGuard', () => {
  let accessRoleServiceSpy: jasmine.SpyObj<AccessRoleService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(() => {
    accessRoleServiceSpy = jasmine.createSpyObj<AccessRoleService>('AccessRoleService', ['isAuthorized']);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        {provide: AccessRoleService, useValue: accessRoleServiceSpy},
        {provide: Router, useValue: routerSpy}
      ]
    });
  });

  it('should allow activation when user has at least one required role', async () => {
    accessRoleServiceSpy.isAuthorized.and.resolveTo(true);

    const guard = adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS]);
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const allowed = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(allowed).toBeTrue();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should redirect to HOME when user lacks required roles', async () => {
    accessRoleServiceSpy.isAuthorized.and.resolveTo(false);

    const guard = adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS]);
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
    const allowed = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(allowed).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith([RedirectionEnum.HOME]);
  });
});
