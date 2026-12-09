import {computed, inject, Injectable} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {catchError, firstValueFrom, of, switchMap} from 'rxjs';
import {UserDbService} from './user-db-service.service';
import {CustomUser} from '../../_models/user/custom-user';
import {AccessRole} from '../../_models/user/access-role';
import {AuthService} from '../../_services/auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class UserFacade {
  private userDb = inject(UserDbService);
  private authService = inject(AuthService);

  public readonly allUsers = toSignal(
    this.authService.loggedUser().pipe(
      switchMap(user => {
        const isAdmin =
          user?.roles?.includes(AccessRole.ADMIN_CORE_SETTINGS) || user?.roles?.includes(AccessRole.ADMIN_PAGE_ACCESS);
        if (isAdmin) {
          return this.userDb.getAll().pipe(
            catchError(err => {
              console.error('Failed to load users', err);
              return of([]);
            })
          );
        } else {
          return of([]);
        }
      })
    )
  );

  /**
   * Computed signal of active, non-deleted users, sorted alphabetically
   */
  public readonly activeUsers = computed(() => {
    const users = this.allUsers();
    if (!users) return undefined;
    return users.filter(u => !u.isDeleted).sort((a, b) => (a.firstName ?? '').localeCompare(b.firstName ?? ''));
  });

  /**
   * Computed signal of deleted users, sorted alphabetically
   */
  public readonly deletedUsers = computed(() => {
    const users = this.allUsers();
    if (!users) return undefined;
    return users.filter(u => u.isDeleted).sort((a, b) => (a.firstName ?? '').localeCompare(b.firstName ?? ''));
  });

  public async getUserByEmailAsync(email: string): Promise<CustomUser[]> {
    return firstValueFrom(this.userDb.getUserByEmail(email));
  }

  public async deleteUser(id: string): Promise<void> {
    return this.userDb.delete(id);
  }

  public async updateUser(docId: string, updatedUser: Partial<CustomUser>): Promise<void> {
    return this.userDb.update(docId, updatedUser);
  }

  public async createUser(newUser: CustomUser): Promise<void> {
    return this.userDb.create(newUser);
  }
}
