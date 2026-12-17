import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideZonelessChangeDetection, signal} from '@angular/core';
import {provideTranslateService} from '@ngx-translate/core';
import {Timestamp} from '@angular/fire/firestore';
import {NotificationBellComponent} from './notification-bell.component';
import {AnnouncementFacade} from '../../_services/announcement/announcement.facade';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {LanguageEnum} from '../../_services/translate/language-enum';
import {AnnouncementWithReadState} from '../../_models/announcement/announcement';

function makeItem(id: string, isRead: boolean): AnnouncementWithReadState {
  return {
    id,
    title: `Title ${id}`,
    body: `Body ${id}`,
    targetMode: 'all',
    targetRoles: [],
    createdAt: Timestamp.fromDate(new Date('2026-01-01T10:00:00Z')),
    createdByUid: 'admin',
    isRead
  };
}

describe('NotificationBellComponent', () => {
  let fixture: ComponentFixture<NotificationBellComponent>;
  let isLoggedInSig: ReturnType<typeof signal<boolean>>;
  let announcementsEnabledSig: ReturnType<typeof signal<boolean>>;
  let announcementsSig: ReturnType<typeof signal<readonly AnnouncementWithReadState[]>>;
  let unreadCountSig: ReturnType<typeof signal<number>>;
  let isLoadingSig: ReturnType<typeof signal<boolean>>;
  let errorSig: ReturnType<typeof signal<string | null>>;
  let facadeMock: {
    announcements: ReturnType<typeof signal<readonly AnnouncementWithReadState[]>>;
    unreadCount: ReturnType<typeof signal<number>>;
    isLoading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    markAsRead: ReturnType<typeof vi.fn>;
    markAllAsRead: ReturnType<typeof vi.fn>;
    retry: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    isLoggedInSig = signal(true);
    announcementsEnabledSig = signal(true);
    announcementsSig = signal<readonly AnnouncementWithReadState[]>([]);
    unreadCountSig = signal(0);
    isLoadingSig = signal(false);
    errorSig = signal<string | null>(null);

    facadeMock = {
      announcements: announcementsSig,
      unreadCount: unreadCountSig,
      isLoading: isLoadingSig,
      error: errorSig,
      markAsRead: vi.fn().mockResolvedValue(undefined),
      markAllAsRead: vi.fn().mockResolvedValue(undefined),
      retry: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: AnnouncementFacade, useValue: facadeMock},
        {provide: PublicSettingsFacade, useValue: {announcementsEnabled: announcementsEnabledSig}},
        {provide: AuthService, useValue: {isLoggedIn: isLoggedInSig}},
        {
          provide: CustomTranslateService,
          useValue: {selectedLanguage: signal(LanguageEnum.POLISH)}
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(NotificationBellComponent);
    fixture.detectChanges();
  });

  it('hides bell when announcementsEnabled is false or user is logged out', () => {
    announcementsEnabledSig.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-bell-btn"]')).toBeNull();

    announcementsEnabledSig.set(true);
    isLoggedInSig.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-bell-btn"]')).toBeNull();
  });

  it('renders badge for 1..9 and 9+ and hides when 0', () => {
    unreadCountSig.set(0);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-bell-badge"]')).toBeNull();

    unreadCountSig.set(5);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-bell-badge"]')?.textContent?.trim()).toBe(
      '5'
    );

    unreadCountSig.set(12);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-bell-badge"]')?.textContent?.trim()).toBe(
      '9+'
    );
  });

  it('opens panel, shows empty, loading, and error states', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-bell-btn"]');
    btn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="notification-empty"]')).not.toBeNull();

    isLoadingSig.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="notification-loading"]')).not.toBeNull();

    isLoadingSig.set(false);
    errorSig.set('announcements.error.loadFailed');
    fixture.detectChanges();
    const retryBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-retry-btn"]');
    expect(retryBtn).not.toBeNull();
    retryBtn.click();
    expect(facadeMock.retry).toHaveBeenCalled();
  });

  it('marks individual and all announcements as read', async () => {
    announcementsSig.set([makeItem('1', false), makeItem('2', true)]);
    unreadCountSig.set(1);
    fixture.detectChanges();

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-bell-btn"]');
    btn.click();
    fixture.detectChanges();

    const itemBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-item-1"]');
    itemBtn.click();
    expect(facadeMock.markAsRead).toHaveBeenCalledWith('1');

    const markAllBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '[data-testid="notification-mark-all-btn"]'
    );
    markAllBtn.click();
    expect(facadeMock.markAllAsRead).toHaveBeenCalled();
  });

  it('handles markAsRead and markAllAsRead rejections gracefully', async () => {
    facadeMock.markAsRead.mockRejectedValueOnce(new Error('network'));
    facadeMock.markAllAsRead.mockRejectedValueOnce(new Error('network'));
    announcementsSig.set([makeItem('1', false)]);
    unreadCountSig.set(1);
    fixture.detectChanges();

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-bell-btn"]');
    btn.click();
    fixture.detectChanges();

    const itemBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="notification-item-1"]');
    itemBtn.click();
    const markAllBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '[data-testid="notification-mark-all-btn"]'
    );
    markAllBtn.click();
    await fixture.whenStable();

    expect(facadeMock.markAsRead).toHaveBeenCalledWith('1');
    expect(facadeMock.markAllAsRead).toHaveBeenCalled();
  });
});
