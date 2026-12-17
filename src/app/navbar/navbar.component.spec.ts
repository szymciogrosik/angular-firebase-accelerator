import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {AccessRoleService} from '../_services/auth/access-role.service';
import {AuthService} from '../_services/auth/auth.service';
import {CustomTranslateService} from '../_services/translate/custom-translate.service';
import {PwaService} from '../_services/util/pwa.service';
import {ThemeService} from '../_services/util/theme.service';
import {PublicSettingsFacade} from '../_database/settings/public-settings.facade';
import {AnnouncementFacade} from '../_services/announcement/announcement.facade';
import {NavbarComponent} from './navbar.component';

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal(null),
            isLoggedIn: signal(false),
            isLoading: signal(false),
            logout: vi.fn().mockResolvedValue(undefined)
          }
        },
        {
          provide: AccessRoleService,
          useValue: {
            isAuthorizedSignal: vi.fn(() => signal(false))
          }
        },
        {
          provide: CustomTranslateService,
          useValue: {
            get: vi.fn((k: string) => k),
            setLanguage: vi.fn(),
            getCurrentLanguage: vi.fn(() => 'pl'),
            selectedLanguage: signal('pl')
          }
        },
        {
          provide: ThemeService,
          useValue: {
            isDarkTheme$: of(false),
            allowDarkMode$: of(true),
            toggleTheme: vi.fn()
          }
        },
        {
          provide: PwaService,
          useValue: {
            isStandalone: signal(false),
            canShowInstallButton: signal(false),
            installApp: vi.fn()
          }
        },
        {
          provide: PublicSettingsFacade,
          useValue: {
            announcementsEnabled: signal(false)
          }
        },
        {
          provide: AnnouncementFacade,
          useValue: {
            announcements: signal([]),
            unreadCount: signal(0),
            isLoading: signal(false),
            error: signal(null)
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
