import {TestBed} from '@angular/core/testing';
import {provideZonelessChangeDetection, signal} from '@angular/core';
import {BehaviorSubject, throwError} from 'rxjs';
import {Timestamp} from '@angular/fire/firestore';
import {AnnouncementFacade} from './announcement.facade';
import {AnnouncementDataService} from './announcement-data.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AuthService} from '../auth/auth.service';
import {LoggerService} from '../logger/logger.service';
import {Announcement, AnnouncementRead} from '../../_models/announcement/announcement';
import {CustomUser} from '../../_models/user/custom-user';
import {AccessRole} from '../../_models/user/access-role';

function makeAnnouncement(overrides: Partial<Announcement> & {id: string}): Announcement {
  return {
    title: 'Test Title',
    body: 'Test Body',
    targetMode: 'all',
    targetRoles: [],
    createdAt: Timestamp.fromDate(new Date('2026-01-01T10:00:00Z')),
    ...overrides
  };
}

describe('AnnouncementFacade', () => {
  let facade: AnnouncementFacade;
  let announcementsSubject: BehaviorSubject<readonly Announcement[]>;
  let readsSubject: BehaviorSubject<readonly AnnouncementRead[]>;
  let announcementsEnabledSignal: ReturnType<typeof signal<boolean>>;
  let currentUserSignal: ReturnType<typeof signal<CustomUser | null>>;
  let dataServiceMock: {
    getLatestAnnouncements$: ReturnType<typeof vi.fn>;
    getLatestAudits$: ReturnType<typeof vi.fn>;
    getUserReads$: ReturnType<typeof vi.fn>;
    markAsRead: ReturnType<typeof vi.fn>;
    markAllAsRead: ReturnType<typeof vi.fn>;
    createAnnouncement: ReturnType<typeof vi.fn>;
    deleteAnnouncement: ReturnType<typeof vi.fn>;
  };
  let loggerMock: {error: ReturnType<typeof vi.fn>};

  beforeEach(() => {
    announcementsSubject = new BehaviorSubject<readonly Announcement[]>([]);
    readsSubject = new BehaviorSubject<readonly AnnouncementRead[]>([]);
    announcementsEnabledSignal = signal<boolean>(false);
    currentUserSignal = signal<CustomUser | null>(null);

    dataServiceMock = {
      getLatestAnnouncements$: vi.fn(() => announcementsSubject.asObservable()),
      getLatestAudits$: vi.fn(() => new BehaviorSubject([]).asObservable()),
      getUserReads$: vi.fn(() => readsSubject.asObservable()),
      markAsRead: vi.fn().mockResolvedValue(undefined),
      markAllAsRead: vi.fn().mockResolvedValue(undefined),
      createAnnouncement: vi.fn().mockResolvedValue(undefined),
      deleteAnnouncement: vi.fn().mockResolvedValue(undefined)
    };
    loggerMock = {error: vi.fn()};

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        AnnouncementFacade,
        {provide: AnnouncementDataService, useValue: dataServiceMock},
        {
          provide: PublicSettingsFacade,
          useValue: {announcementsEnabled: announcementsEnabledSignal}
        },
        {
          provide: AuthService,
          useValue: {currentUser: currentUserSignal}
        },
        {provide: LoggerService, useValue: loggerMock}
      ]
    });

    facade = TestBed.inject(AnnouncementFacade);
    TestBed.tick();
  });

  it('does not subscribe to Firestore when announcementsEnabled is false', () => {
    currentUserSignal.set({
      id: 'u1',
      uid: 'u1',
      email: 'user@test.com',
      firstName: 'Jan',
      lastName: 'Kowalski',
      roles: []
    });
    TestBed.tick();

    expect(dataServiceMock.getLatestAnnouncements$).not.toHaveBeenCalled();
    expect(dataServiceMock.getUserReads$).not.toHaveBeenCalled();
    expect(facade.announcements()).toEqual([]);
    expect(facade.unreadCount()).toBe(0);
  });

  it('does not subscribe to Firestore when user is not logged in', () => {
    announcementsEnabledSignal.set(true);
    currentUserSignal.set(null);
    TestBed.tick();

    expect(dataServiceMock.getLatestAnnouncements$).not.toHaveBeenCalled();
    expect(dataServiceMock.getUserReads$).not.toHaveBeenCalled();
    expect(facade.announcements()).toEqual([]);
  });

  it('filters announcements by all, roles, and no_roles for user without roles', () => {
    announcementsEnabledSignal.set(true);
    currentUserSignal.set({
      id: 'u-no-roles',
      uid: 'u-no-roles',
      email: 'plain@test.com',
      firstName: 'Plain',
      lastName: 'User',
      roles: []
    });
    announcementsSubject.next([
      makeAnnouncement({id: 'a-all', targetMode: 'all'}),
      makeAnnouncement({id: 'a-roles', targetMode: 'roles', targetRoles: [AccessRole.ADMIN_CORE_SETTINGS]}),
      makeAnnouncement({id: 'a-noroles', targetMode: 'no_roles'})
    ]);
    TestBed.tick();

    expect(facade.announcements().map(a => a.id)).toEqual(['a-all', 'a-noroles']);
    expect(facade.unreadCount()).toBe(2);
  });

  it('filters announcements by roles (single and multiple) and excludes no_roles for user with roles', () => {
    announcementsEnabledSignal.set(true);
    currentUserSignal.set({
      id: 'u-admin',
      uid: 'u-admin',
      email: 'admin@test.com',
      firstName: 'Admin',
      lastName: 'User',
      roles: [AccessRole.ADMIN_PAGE_ACCESS]
    });
    announcementsSubject.next([
      makeAnnouncement({id: 'a-all', targetMode: 'all'}),
      makeAnnouncement({id: 'a-match-one', targetMode: 'roles', targetRoles: [AccessRole.ADMIN_PAGE_ACCESS]}),
      makeAnnouncement({
        id: 'a-match-multi',
        targetMode: 'roles',
        targetRoles: [AccessRole.ADMIN_CORE_SETTINGS, AccessRole.ADMIN_PAGE_ACCESS]
      }),
      makeAnnouncement({
        id: 'a-nomatch',
        targetMode: 'roles',
        targetRoles: [AccessRole.ADMIN_ANNOUNCEMENTS_MANAGEMENT]
      }),
      makeAnnouncement({id: 'a-noroles', targetMode: 'no_roles'})
    ]);
    TestBed.tick();

    expect(facade.announcements().map(a => a.id)).toEqual(['a-all', 'a-match-one', 'a-match-multi']);
    expect(facade.unreadCount()).toBe(3);
  });

  it('computes unreadCount and marks single and all as read', async () => {
    announcementsEnabledSignal.set(true);
    currentUserSignal.set({
      id: 'u1',
      uid: 'u1',
      email: 'user@test.com',
      firstName: 'Jan',
      lastName: 'Kowalski',
      roles: []
    });
    announcementsSubject.next([makeAnnouncement({id: 'a1'}), makeAnnouncement({id: 'a2'})]);
    readsSubject.next([{announcementId: 'a1', readAt: Timestamp.now()}]);
    TestBed.tick();

    expect(facade.unreadCount()).toBe(1);
    expect(facade.announcements().find(a => a.id === 'a1')?.isRead).toBe(true);
    expect(facade.announcements().find(a => a.id === 'a2')?.isRead).toBe(false);

    await facade.markAsRead('a2');
    expect(dataServiceMock.markAsRead).toHaveBeenCalledWith('u1', 'a2');

    await facade.markAllAsRead();
    expect(dataServiceMock.markAllAsRead).toHaveBeenCalledWith('u1', ['a2']);
  });

  it('sets error state when Firestore stream fails and supports retry', () => {
    dataServiceMock.getLatestAnnouncements$.mockReturnValueOnce(throwError(() => new Error('permission-denied')));
    announcementsEnabledSignal.set(true);
    currentUserSignal.set({
      id: 'u1',
      uid: 'u1',
      email: 'user@test.com',
      firstName: 'Jan',
      lastName: 'Kowalski',
      roles: []
    });
    TestBed.tick();

    expect(facade.error()).toBe('announcements.error.loadFailed');
    expect(loggerMock.error).toHaveBeenCalled();

    facade.retry();
    TestBed.tick();
    expect(facade.error()).toBeNull();
  });

  it('does not re-subscribe to Firestore when user profile updates with the same uid', () => {
    announcementsEnabledSignal.set(true);
    currentUserSignal.set({
      id: 'u1',
      uid: 'u1',
      email: 'user@test.com',
      firstName: 'Jan',
      lastName: 'Kowalski',
      roles: []
    });
    TestBed.tick();
    expect(dataServiceMock.getLatestAnnouncements$).toHaveBeenCalledTimes(1);

    currentUserSignal.set({
      id: 'u1',
      uid: 'u1',
      email: 'user@test.com',
      firstName: 'Janusz',
      lastName: 'Kowalski',
      roles: []
    });
    TestBed.tick();
    expect(dataServiceMock.getLatestAnnouncements$).toHaveBeenCalledTimes(1);
  });
});
