import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {AdminComponent} from './admin.component';
import {AuthService} from '../_services/auth/auth.service';
import {APP_CONFIG} from '../app.config.token';
import {AccessRole} from '../_models/user/access-role';
import {RedirectionEnum} from '../../utils/redirection.enum';

describe('AdminComponent', () => {
  const currentUserSignal = signal<{firstName: string; roles: AccessRole[]} | null>(null);

  beforeEach(async () => {
    currentUserSignal.set({
      firstName: 'Szymon',
      roles: [AccessRole.ADMIN_PAGE_ACCESS, AccessRole.ADMIN_CORE_SETTINGS]
    });

    await TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        {provide: APP_CONFIG, useValue: {production: true}},
        {
          provide: AuthService,
          useValue: {currentUser: currentUserSignal}
        }
      ]
    }).compileComponents();
  });

  it('should render navigation tree for users with ADMIN_CORE_SETTINGS', () => {
    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      navTree: () => ReadonlyArray<{id: string; children?: ReadonlyArray<{children?: ReadonlyArray<{route?: string}>}>}>;
    };
    const tree = component.navTree();
    expect(tree.length).toBe(1);
    expect(tree[0].id).toBe('settings');
    expect(tree[0].children?.[0].children?.[0].route).toBe(
      `${RedirectionEnum.SEP}${RedirectionEnum.ADMIN}${RedirectionEnum.SEP}${RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS}`
    );
  });

  it('should hide navigation items when user lacks required role', () => {
    currentUserSignal.set({
      firstName: 'Szymon',
      roles: [AccessRole.ADMIN_PAGE_ACCESS]
    });

    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {navTree: () => ReadonlyArray<unknown>};
    expect(component.navTree().length).toBe(0);
  });

  it('should toggle mobile navigation sheet open and closed', () => {
    const fixture = TestBed.createComponent(AdminComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      mobileNavOpen: () => boolean;
      openMobileNav: () => void;
      closeMobileNav: () => void;
    };

    expect(component.mobileNavOpen()).toBeFalse();
    component.openMobileNav();
    expect(component.mobileNavOpen()).toBeTrue();
    component.closeMobileNav();
    expect(component.mobileNavOpen()).toBeFalse();
  });
});
