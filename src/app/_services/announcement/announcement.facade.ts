import {computed, inject, Injectable, signal} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap} from 'rxjs';
import {
  Announcement,
  AnnouncementRead,
  AnnouncementTargetMode,
  AnnouncementWithReadState
} from '../../_models/announcement/announcement';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AuthService} from '../auth/auth.service';
import {LoggerService} from '../logger/logger.service';
import {AnnouncementDataService} from './announcement-data.service';

interface AnnouncementStreamState {
  readonly announcements: readonly Announcement[];
  readonly reads: readonly AnnouncementRead[];
  readonly isLoading: boolean;
  readonly error: string | null;
}

const EMPTY_STATE: AnnouncementStreamState = {
  announcements: [],
  reads: [],
  isLoading: false,
  error: null
};

const LOADING_STATE: AnnouncementStreamState = {
  announcements: [],
  reads: [],
  isLoading: true,
  error: null
};

@Injectable({
  providedIn: 'root'
})
export class AnnouncementFacade {
  private readonly dataService = inject(AnnouncementDataService);
  private readonly publicSettingsFacade = inject(PublicSettingsFacade);
  private readonly authService = inject(AuthService);
  private readonly logger = inject(LoggerService);

  private readonly retryCounter = signal(0);

  private readonly streamParams = computed(() => ({
    enabled: this.publicSettingsFacade.announcementsEnabled(),
    uid: this.authService.currentUser()?.id ?? null,
    retry: this.retryCounter()
  }));

  private readonly state = toSignal(
    toObservable(this.streamParams).pipe(
      distinctUntilChanged((a, b) => a.enabled === b.enabled && a.uid === b.uid && a.retry === b.retry),
      switchMap(({enabled, uid}) => {
        if (!enabled || !uid) {
          return of(EMPTY_STATE);
        }
        return combineLatest([this.dataService.getLatestAnnouncements$(50), this.dataService.getUserReads$(uid)]).pipe(
          map(([announcements, reads]): AnnouncementStreamState => ({
            announcements,
            reads,
            isLoading: false,
            error: null
          })),
          startWith(LOADING_STATE),
          catchError(err => {
            this.logger.error('Failed to load announcements', err);
            return of<AnnouncementStreamState>({
              announcements: [],
              reads: [],
              isLoading: false,
              error: 'announcements.error.loadFailed'
            });
          })
        );
      })
    ),
    {initialValue: EMPTY_STATE}
  );

  readonly allAnnouncements = computed(() => this.state().announcements);
  readonly isLoading = computed(() => this.state().isLoading);
  readonly error = computed(() => this.state().error);

  private readonly readIds = computed(() => new Set(this.state().reads.map(r => r.announcementId)));

  readonly announcements = computed<readonly AnnouncementWithReadState[]>(() => {
    const user = this.authService.currentUser();
    if (!user || !this.publicSettingsFacade.announcementsEnabled()) {
      return [];
    }
    const userRoles: readonly string[] = user.roles ?? [];
    const readSet = this.readIds();

    return this.state()
      .announcements.filter((a): a is Announcement & {id: string} => {
        if (!a.id) {
          return false;
        }
        if (a.targetMode === 'all') {
          return true;
        }
        if (a.targetMode === 'no_roles') {
          return userRoles.length === 0;
        }
        return a.targetRoles.some(role => userRoles.includes(role));
      })
      .map(a => ({
        ...a,
        isRead: readSet.has(a.id)
      }));
  });

  readonly unreadCount = computed(() => this.announcements().filter(a => !a.isRead).length);

  retry(): void {
    this.retryCounter.update(v => v + 1);
  }

  async markAsRead(announcementId: string): Promise<void> {
    const uid = this.authService.currentUser()?.id;
    if (!uid) {
      return;
    }
    await this.dataService.markAsRead(uid, announcementId);
  }

  async markAllAsRead(): Promise<void> {
    const uid = this.authService.currentUser()?.id;
    if (!uid) {
      return;
    }
    const unreadIds = this.announcements()
      .filter(a => !a.isRead)
      .map(a => a.id);
    if (unreadIds.length === 0) {
      return;
    }
    await this.dataService.markAllAsRead(uid, unreadIds);
  }

  async createAnnouncement(payload: {
    readonly title: string;
    readonly body: string;
    readonly targetMode: AnnouncementTargetMode;
    readonly targetRoles: readonly string[];
  }): Promise<void> {
    const user = this.authService.currentUser();
    const uid = user?.id;
    if (!uid || !user) {
      throw new Error('User must be authenticated to create an announcement');
    }
    const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
    const createdByName = fullName ? `${fullName} (${user.email})` : user.email;
    await this.dataService.createAnnouncement({
      title: payload.title.trim(),
      body: payload.body.trim(),
      targetMode: payload.targetMode,
      targetRoles: payload.targetMode === 'roles' ? payload.targetRoles : [],
      createdByUid: uid,
      createdByName: createdByName.slice(0, 150)
    });
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await this.dataService.deleteAnnouncement(id);
  }
}
