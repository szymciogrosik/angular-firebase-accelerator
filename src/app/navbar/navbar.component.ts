import {ChangeDetectionStrategy, Component, computed, HostListener, inject, signal} from '@angular/core';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {CustomTranslateService} from '../_services/translate/custom-translate.service';
import {LanguageEnum} from '../_services/translate/language-enum';
import {AuthService} from '../_services/auth/auth.service';
import {AccessRoleService} from '../_services/auth/access-role.service';
import {AccessRole} from '../_models/user/access-role';
import {Router, RouterModule} from '@angular/router';
import {ThemeService} from '../_services/util/theme.service';
import {PwaService} from '../_services/util/pwa.service';
import {CommonModule} from '@angular/common';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatMenuModule} from '@angular/material/menu';
import {MatToolbarModule} from '@angular/material/toolbar';
import {toSignal} from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    TranslatePipe,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    RouterModule,
    MatToolbarModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent {
  protected readonly LanguageEnum = LanguageEnum;
  protected readonly rp = RedirectionEnum;

  protected translateService = inject(CustomTranslateService);
  protected authService = inject(AuthService);
  private accessService = inject(AccessRoleService);
  private router = inject(Router);
  public themeService = inject(ThemeService);
  protected pwaService = inject(PwaService);

  protected isAdmin = this.accessService.isAuthorizedSignal(AccessRole.ADMIN_PAGE_ACCESS);
  protected currentUser = this.authService.currentUser;
  protected isDarkTheme = toSignal(this.themeService.isDarkTheme$);
  protected allowDarkMode = toSignal(this.themeService.allowDarkMode$);
  protected isAuthenticated = this.authService.isLoggedIn;
  protected mobileMenuOpen = signal<boolean>(false);
  protected mobileLangExpanded = signal<boolean>(false);
  protected isDraggingSheet = signal<boolean>(false);
  protected sheetDragY = signal<number>(0);

  private dragStartY: number | null = null;
  private readonly dragDismissThresholdPx = 80;

  protected readonly sheetTransform = computed<string | null>(() => {
    const y = this.sheetDragY();
    if (this.isDraggingSheet() && y > 0) {
      return `translateY(${y}px)`;
    }
    return null;
  });

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.mobileMenuOpen()) {
      this.closeMobileMenu();
    }
  }

  protected toggleMobileMenu(): void {
    this.isDraggingSheet.set(false);
    this.sheetDragY.set(0);
    this.mobileMenuOpen.update(open => !open);
  }

  protected closeMobileMenu(): void {
    this.isDraggingSheet.set(false);
    this.sheetDragY.set(0);
    this.mobileMenuOpen.set(false);
    this.mobileLangExpanded.set(false);
  }

  protected onSheetPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    this.dragStartY = event.clientY;
    this.isDraggingSheet.set(true);
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  protected onSheetPointerMove(event: PointerEvent): void {
    if (!this.isDraggingSheet() || this.dragStartY === null) {
      return;
    }
    const deltaY = Math.max(0, event.clientY - this.dragStartY);
    this.sheetDragY.set(deltaY);
  }

  protected onSheetPointerUp(): void {
    if (!this.isDraggingSheet()) {
      return;
    }
    const draggedDistance = this.sheetDragY();
    this.dragStartY = null;
    this.isDraggingSheet.set(false);

    if (draggedDistance > this.dragDismissThresholdPx) {
      this.closeMobileMenu();
    } else {
      this.sheetDragY.set(0);
    }
  }

  protected toggleMobileLang(): void {
    this.mobileLangExpanded.update(open => !open);
  }

  protected setTheme(wantDark: boolean): void {
    if (!this.allowDarkMode()) return;
    if (this.isDarkTheme() !== wantDark) {
      this.themeService.toggleTheme();
    }
  }

  protected setLanguage(lang: LanguageEnum): void {
    this.translateService.setLanguage(lang);
    this.mobileLangExpanded.set(false);
  }

  protected triggerInstallFromSheet(): void {
    this.closeMobileMenu();
    this.pwaService.promptInstall();
  }

  logout(): void {
    this.closeMobileMenu();
    this.authService.logout(true);
  }

  navigateToAdminPanel(): void {
    this.closeMobileMenu();
    this.router.navigate(['/' + RedirectionEnum.ADMIN]);
  }

  navigateToProfile(): void {
    this.closeMobileMenu();
    this.router.navigate(['/' + RedirectionEnum.PROFILE]);
  }

  navigateToLogin(): void {
    this.closeMobileMenu();
    this.router.navigate(['/' + RedirectionEnum.LOGIN]);
  }

  protected readonly AccessRoleService = AccessRoleService;
  protected readonly AccessRole = AccessRole;
}

