import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild
} from '@angular/core';
import {DOCUMENT} from '@angular/common';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {CustomTranslateService} from '../_services/translate/custom-translate.service';
import {LanguageEnum} from '../_services/translate/language-enum';
import {AuthService} from '../_services/auth/auth.service';
import {AccessRoleService} from '../_services/auth/access-role.service';
import {AccessRole} from '../_models/user/access-role';
import {Router, RouterModule} from '@angular/router';
import {ThemeService} from '../_services/util/theme.service';
import {PwaService} from '../_services/util/pwa.service';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatMenuModule} from '@angular/material/menu';
import {MatToolbarModule} from '@angular/material/toolbar';
import {A11yModule} from '@angular/cdk/a11y';
import {toSignal} from '@angular/core/rxjs-interop';
import {BrandIconComponent} from '../_shared-components/brand-icon/brand-icon.component';
import {NotificationBellComponent} from './notification-bell/notification-bell.component';
import {PublicSettingsFacade} from '../_database/settings/public-settings.facade';
import {AnnouncementFacade} from '../_services/announcement/announcement.facade';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  standalone: true,
  imports: [
    TranslatePipe,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    RouterModule,
    MatToolbarModule,
    A11yModule,
    BrandIconComponent,
    NotificationBellComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent implements AfterViewInit {
  protected readonly LanguageEnum = LanguageEnum;
  protected readonly rp = RedirectionEnum;

  private readonly toolbarRef = viewChild('toolbarRef', {read: ElementRef});
  private readonly brandRef = viewChild('brandRef', {read: ElementRef});
  private readonly fullMenuRef = viewChild<ElementRef<HTMLElement>>('fullMenuRef');
  private readonly mobileBellRef = viewChild<NotificationBellComponent>('mobileBellRef');

  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly document = inject(DOCUMENT);
  protected translateService = inject(CustomTranslateService);
  protected authService = inject(AuthService);
  private accessService = inject(AccessRoleService);
  private router = inject(Router);
  public themeService = inject(ThemeService);
  protected pwaService = inject(PwaService);
  private readonly publicSettingsFacade = inject(PublicSettingsFacade);
  private readonly announcementFacade = inject(AnnouncementFacade);

  protected isAdmin = this.accessService.isAuthorizedSignal(AccessRole.ADMIN_PAGE_ACCESS);
  protected currentUser = this.authService.currentUser;
  protected readonly isDarkTheme = toSignal(this.themeService.isDarkTheme$);
  protected readonly allowDarkMode = toSignal(this.themeService.allowDarkMode$);
  protected readonly announcementsEnabled = this.publicSettingsFacade.announcementsEnabled;
  protected readonly unreadCount = this.announcementFacade.unreadCount;
  protected isAuthenticated = this.authService.isLoggedIn;
  protected readonly isCompactMenu = signal<boolean>(false);
  protected readonly mobileMenuOpen = signal<boolean>(false);
  protected readonly mobileLangExpanded = signal<boolean>(false);
  protected readonly isDraggingSheet = signal<boolean>(false);
  protected readonly sheetDragY = signal<number>(0);

  private dragStartY: number | null = null;
  private readonly dragDismissThresholdPx = 80;
  private readonly compactBufferPx = 24;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
    });

    effect(() => {
      // Re-measure whenever navbar items or language change
      this.isAdmin();
      this.isAuthenticated();
      this.currentUser();
      this.allowDarkMode();
      this.publicSettingsFacade.announcementsEnabled();
      this.pwaService.canShowInstallButton();
      this.translateService.selectedLanguage();
      this.scheduleOverflowCheck();
    });
  }

  ngAfterViewInit(): void {
    const toolbarEl = this.toolbarRef()?.nativeElement;
    const brandEl = this.brandRef()?.nativeElement;
    const fullMenuEl = this.fullMenuRef()?.nativeElement;

    if (typeof ResizeObserver !== 'undefined' && toolbarEl) {
      this.resizeObserver = new ResizeObserver(() => this.updateCompactMode());
      this.resizeObserver.observe(toolbarEl);
      if (brandEl) this.resizeObserver.observe(brandEl);
      if (fullMenuEl) this.resizeObserver.observe(fullMenuEl);
    }

    this.scheduleOverflowCheck();
  }

  private scheduleOverflowCheck(): void {
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => this.updateCompactMode());
    } else {
      this.updateCompactMode();
    }
  }

  private updateCompactMode(): void {
    const toolbarEl = this.toolbarRef()?.nativeElement;
    const brandEl = this.brandRef()?.nativeElement;
    const fullMenuEl = this.fullMenuRef()?.nativeElement;
    if (!toolbarEl || !brandEl || !fullMenuEl) {
      return;
    }

    const toolbarWidth = toolbarEl.clientWidth;
    if (toolbarWidth <= 0) {
      return;
    }

    const style = typeof getComputedStyle !== 'undefined' ? getComputedStyle(toolbarEl) : null;
    const horizontalPadding = style ? (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0) : 32;
    const availableWidth = toolbarWidth - horizontalPadding;
    const requiredWidth = brandEl.scrollWidth + fullMenuEl.scrollWidth + this.compactBufferPx;
    const shouldCollapse = availableWidth < requiredWidth;

    if (this.isCompactMenu() !== shouldCollapse) {
      this.isCompactMenu.set(shouldCollapse);
      if (!shouldCollapse && this.mobileMenuOpen()) {
        this.closeMobileMenu();
      }
    }
  }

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
    const activeEl = this.document.activeElement;
    if (activeEl instanceof HTMLElement && activeEl.closest('.mobile-bottom-sheet')) {
      activeEl.blur();
    }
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
    this.cdr.detectChanges();
    this.pwaService.promptInstall();
  }

  protected openMobileMessages(): void {
    this.closeMobileMenu();
    this.mobileBellRef()?.openPanel();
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
}
