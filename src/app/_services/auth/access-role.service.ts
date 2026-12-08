import {computed, inject, Injectable, Injector, Signal} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {AuthService} from './auth.service';
import {AccessRole} from '../../_models/user/access-role';
import {filter, firstValueFrom, take} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AccessRoleService {
  private readonly authService = inject(AuthService);
  private readonly injector = inject(Injector);

  public isAuthorizedSignal(requestedRole: AccessRole): Signal<boolean> {
    return computed(() => {
      const user = this.authService.currentUser();
      return !!user?.roles.includes(requestedRole);
    });
  }

  public hasAnyRoleSignal(requestedRoles: AccessRole[]): Signal<boolean> {
    return computed(() => {
      const user = this.authService.currentUser();
      if (!user?.roles) return false;
      return requestedRoles.some(role => user.roles.includes(role));
    });
  }

  public async isAuthorized(requestedRole: AccessRole): Promise<boolean> {
    try {
      if (typeof this.authService.isLoading === 'function' && this.authService.isLoading()) {
        await firstValueFrom(
          toObservable(this.authService.isLoading, {injector: this.injector}).pipe(
            filter(loading => !loading),
            take(1)
          )
        );
      }
      const user =
        (typeof this.authService.currentUser === 'function' ? this.authService.currentUser() : null) ??
        (await firstValueFrom(this.authService.loggedUser()));
      return !!user?.roles.includes(requestedRole);
    } catch {
      return false;
    }
  }
}
