import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, Router, RouterStateSnapshot} from '@angular/router';
import {firstValueFrom, isObservable} from 'rxjs';
import {adminRoleGuard} from './adminRoleGuard';
import {AccessRoleService} from '../auth/access-role.service';
import {AccessRole} from '../../_models/user/access-role';
import {RedirectionEnum} from '../../../utils/redirection.enum';

describe('adminRoleGuard', () => {
  let accessRoleServiceSpy: any;
  let routerSpy: any;

  beforeEach(() => {
    accessRoleServiceSpy = {
      isAuthorized: vi.fn().mockName('AccessRoleService.isAuthorized')
    };
    routerSpy = {
      navigate: vi.fn().mockName('Router.navigate'),
      createUrlTree: vi
        .fn()
        .mockName('Router.createUrlTree')
        .mockReturnValue({} as any)
    };

    TestBed.configureTestingModule({
      providers: [
        {provide: AccessRoleService, useValue: accessRoleServiceSpy},
        {provide: Router, useValue: routerSpy}
      ]
    });
  });

  it('should allow activation when user has at least one required role', async () => {
    accessRoleServiceSpy.isAuthorized.mockResolvedValue(true);

    const guard = adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS]);
    const result = TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
    const allowed = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(allowed).toBe(true);
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should redirect to HOME when user lacks required roles', async () => {
    accessRoleServiceSpy.isAuthorized.mockResolvedValue(false);

    const guard = adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS]);
    const result = TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
    const allowed = isObservable(result) ? await firstValueFrom(result) : await result;

    expect(routerSpy.createUrlTree).toHaveBeenCalledWith([RedirectionEnum.ACCESS_DENIED]);
    expect(allowed).not.toBe(true);
  });
});
