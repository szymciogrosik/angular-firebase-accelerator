import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  signal
} from '@angular/core';
import {DOCUMENT} from '@angular/common';
import {Timestamp} from '@angular/fire/firestore';
import {A11yModule} from '@angular/cdk/a11y';
import {MatButtonModule} from '@angular/material/button';
import {MatDialog} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {AnnouncementWithReadState} from '../../_models/announcement/announcement';
import {AnnouncementFacade} from '../../_services/announcement/announcement.facade';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {LanguageEnum} from '../../_services/translate/language-enum';
import {LoggerService} from '../../_services/logger/logger.service';
import {SkeletonComponent} from '../../_shared-components/skeleton/skeleton.component';
import {FormattedTextComponent} from '../../_shared-components/formatted-text/formatted-text.component';
import {AnnouncementDetailDialogComponent} from './announcement-detail-dialog/announcement-detail-dialog.component';

@Component({
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
  imports: [A11yModule, MatButtonModule, MatIconModule, TranslatePipe, SkeletonComponent, FormattedTextComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotificationBellComponent {
  private readonly announcementFacade = inject(AnnouncementFacade);
  private readonly publicSettingsFacade = inject(PublicSettingsFacade);
  private readonly authService = inject(AuthService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly logger = inject(LoggerService);
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly isMobile = input<boolean>(false);

  protected readonly isOpen = signal<boolean>(false);
  protected readonly isMarkingAll = signal<boolean>(false);
  protected readonly isDraggingSheet = signal<boolean>(false);
  protected readonly sheetDragY = signal<number>(0);

  private dragStartY: number | null = null;
  private readonly dragDismissThresholdPx = 80;

  protected readonly isFeatureEnabled = computed(
    () => this.authService.isLoggedIn() && this.publicSettingsFacade.announcementsEnabled()
  );
  protected readonly announcements = this.announcementFacade.announcements;
  protected readonly unreadCount = this.announcementFacade.unreadCount;
  protected readonly isLoading = this.announcementFacade.isLoading;
  protected readonly error = this.announcementFacade.error;

  protected readonly showTriggerButton = computed(() => {
    if (!this.isFeatureEnabled()) {
      return false;
    }
    // On mobile, show bell in top bar only when there are unread messages (otherwise accessible via burger menu)
    return this.isMobile() ? this.unreadCount() > 0 : true;
  });

  protected readonly badgeText = computed(() => {
    const count = this.unreadCount();
    return count > 9 ? '9+' : String(count);
  });

  protected readonly sheetTransform = computed<string | null>(() => {
    const y = this.sheetDragY();
    if (this.isDraggingSheet() && y > 0) {
      return `translateY(${y}px)`;
    }
    return null;
  });

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.closePanel();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen() || this.isMobile()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.closePanel();
    }
  }

  openPanel(): void {
    if (!this.isFeatureEnabled()) {
      return;
    }
    this.isDraggingSheet.set(false);
    this.sheetDragY.set(0);
    this.isOpen.set(true);
  }

  protected togglePanel(): void {
    if (this.isOpen()) {
      this.closePanel();
    } else {
      this.openPanel();
    }
  }

  protected closePanel(): void {
    const activeEl = this.document.activeElement;
    if (activeEl instanceof HTMLElement && activeEl.closest('.notification-panel')) {
      activeEl.blur();
    }
    this.isDraggingSheet.set(false);
    this.sheetDragY.set(0);
    this.isOpen.set(false);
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
      this.closePanel();
    } else {
      this.sheetDragY.set(0);
    }
  }

  protected async openMessage(item: AnnouncementWithReadState): Promise<void> {
    this.closePanel();
    this.dialog.open(AnnouncementDetailDialogComponent, {
      width: '92vw',
      maxWidth: '640px',
      autoFocus: 'first-tabbable',
      data: {
        title: item.title,
        body: item.body,
        formattedDate: this.formatDate(item.createdAt)
      }
    });
    if (!item.isRead) {
      await this.markAsRead(item);
    }
  }

  protected async markAsRead(item: AnnouncementWithReadState, event?: Event): Promise<void> {
    event?.stopPropagation();
    if (item.isRead) {
      return;
    }
    try {
      await this.announcementFacade.markAsRead(item.id);
    } catch (err) {
      this.logger.error('Failed to mark announcement as read', err);
    }
  }

  protected async markAllAsRead(): Promise<void> {
    if (this.unreadCount() === 0 || this.isMarkingAll()) {
      return;
    }
    this.isMarkingAll.set(true);
    try {
      await this.announcementFacade.markAllAsRead();
    } catch (err) {
      this.logger.error('Failed to mark all announcements as read', err);
    } finally {
      this.isMarkingAll.set(false);
    }
  }

  protected retry(): void {
    this.announcementFacade.retry();
  }

  protected formatDate(timestamp: Timestamp | null | undefined): string {
    if (!timestamp || typeof timestamp.toDate !== 'function') {
      return '';
    }
    const locale = this.translateService.selectedLanguage() === LanguageEnum.ENGLISH ? 'en-US' : 'pl-PL';
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(timestamp.toDate());
  }
}
