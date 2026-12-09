import {computed, inject, Injectable, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {QueryDocumentSnapshot} from '@angular/fire/firestore';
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

  private readonly paginatedUsers = signal<ReadonlyArray<CustomUser>>([]);
  private lastCursor: QueryDocumentSnapshot<CustomUser> | null = null;
  public readonly hasMoreUsers = signal<boolean>(false);
  public readonly loadingMoreUsers = signal<boolean>(false);

  public async loadUsersPage(pageSize = 25, reset = false): Promise<ReadonlyArray<CustomUser>> {
    if (this.loadingMoreUsers()) {
      return this.paginatedUsers();
    }
    this.loadingMoreUsers.set(true);
    try {
      const cursor = reset ? null : this.lastCursor;
      const page = await this.userDb.getPage(pageSize, cursor);
      this.lastCursor = page.lastCursor;
      this.hasMoreUsers.set(page.hasMore);
      const next = reset ? page.items : [...this.paginatedUsers(), ...page.items];
      this.paginatedUsers.set(next);
      return next;
    } finally {
      this.loadingMoreUsers.set(false);
    }
  }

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
