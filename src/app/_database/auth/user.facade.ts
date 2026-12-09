import {computed, inject, Injectable, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {QueryDocumentSnapshot} from '@angular/fire/firestore';
import {BehaviorSubject, catchError, combineLatest, firstValueFrom, of, switchMap} from 'rxjs';
import {UserDbService} from './user-db-service.service';
import {CustomUser} from '../../_models/user/custom-user';
import {AccessRole} from '../../_models/user/access-role';
import {AuthService} from '../../_services/auth/auth.service';
import {LoggerService} from '../../_services/logger/logger.service';

@Injectable({
  providedIn: 'root'
})
export class UserFacade {
  private readonly userDb = inject(UserDbService);
  private readonly authService = inject(AuthService);
  private readonly logger = inject(LoggerService);
  private readonly usersStreamEnabled$ = new BehaviorSubject<boolean>(false);

  public readonly allUsers = toSignal(
    combineLatest([this.authService.loggedUser(), this.usersStreamEnabled$]).pipe(
      switchMap(([user, enabled]) => {
        if (!enabled) {
          return of<CustomUser[] | undefined>(undefined);
        }
        const isAdmin =
          user?.roles?.includes(AccessRole.ADMIN_CORE_SETTINGS) || user?.roles?.includes(AccessRole.ADMIN_PAGE_ACCESS);
        if (isAdmin) {
          return this.userDb.getAll().pipe(
            catchError(err => {
              this.logger.error('Failed to load users', err);
              return of([]);
            })
          );
        } else {
          return of([]);
        }
      })
    )
  );

  public enableUsersStream(): void {
    if (!this.usersStreamEnabled$.value) {
      this.usersStreamEnabled$.next(true);
    }
  }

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

  private readonly _paginatedUsers = signal<ReadonlyArray<CustomUser>>([]);
  public readonly paginatedUsers = this._paginatedUsers.asReadonly();
  private lastCursor: QueryDocumentSnapshot<CustomUser> | null = null;
  public readonly hasMoreUsers = signal<boolean>(false);
  public readonly loadingMoreUsers = signal<boolean>(false);

  public async loadUsersPage(pageSize = 25, reset = false): Promise<ReadonlyArray<CustomUser>> {
    if (this.loadingMoreUsers()) {
      return this._paginatedUsers();
    }
    this.loadingMoreUsers.set(true);
    try {
      const cursor = reset ? null : this.lastCursor;
      const page = await this.userDb.getPage(pageSize, cursor);
      this.lastCursor = page.lastCursor;
      this.hasMoreUsers.set(page.hasMore);
      const next = reset ? page.items : [...this._paginatedUsers(), ...page.items];
      this._paginatedUsers.set(next);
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
