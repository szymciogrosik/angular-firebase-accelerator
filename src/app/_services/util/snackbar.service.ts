import {Injectable, inject} from '@angular/core';
import {
  MatSnackBar,
  MatSnackBarConfig,
  MatSnackBarRef,
  MatSnackBarVerticalPosition,
  TextOnlySnackBar
} from '@angular/material/snack-bar';
import {CustomTranslateService} from '../translate/custom-translate.service';

@Injectable({
  providedIn: 'root'
})
export class SnackbarService {
  static SHORT_DURATION: number = 5000;
  static MEDIUM_DURATION: number = 7500;
  static LONG_DURATION: number = 20000;
  static MOBILE_BREAKPOINT_PX: number = 768;

  static DISMISS_ACTION: string = 'snackbar.default.dismiss';

  private snackBar = inject(MatSnackBar);
  private translateService = inject(CustomTranslateService);

  public openCustomSnackBar(message: string, action: string, duration: number): void {
    this.openTimed(message, action, {duration});
  }

  public openSnackBar(message: string): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration: SnackbarService.MEDIUM_DURATION
    });
  }

  public openShortSnackBar(message: string): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration: SnackbarService.SHORT_DURATION
    });
  }

  public openLongSnackBar(message: string): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration: SnackbarService.LONG_DURATION
    });
  }

  public openForeverSnackBar(message: string, action?: string, onAction?: () => void): void {
    const ref = this.snackBar.open(message, action ?? this.translateService.get(SnackbarService.DISMISS_ACTION), {
      verticalPosition: this.getVerticalPosition()
    });
    this.attachSwipeToDismiss(ref);
    if (onAction) {
      ref.onAction().subscribe(() => onAction());
    }
  }

  public success(message: string, duration: number = SnackbarService.SHORT_DURATION): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration,
      panelClass: ['snackbar-success'],
      politeness: 'polite'
    });
  }

  public error(message: string, duration: number = SnackbarService.MEDIUM_DURATION): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration,
      panelClass: ['snackbar-error'],
      politeness: 'assertive'
    });
  }

  public warning(message: string, duration: number = SnackbarService.MEDIUM_DURATION): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration,
      panelClass: ['snackbar-warning'],
      politeness: 'polite'
    });
  }

  public info(message: string, duration: number = SnackbarService.SHORT_DURATION): void {
    this.openTimed(message, this.translateService.get(SnackbarService.DISMISS_ACTION), {
      duration,
      panelClass: ['snackbar-info'],
      politeness: 'polite'
    });
  }

  private openTimed(message: string, action: string, config: MatSnackBarConfig): MatSnackBarRef<TextOnlySnackBar> {
    const duration = config.duration;
    const existingClasses = Array.isArray(config.panelClass)
      ? config.panelClass
      : config.panelClass
        ? [config.panelClass]
        : [];
    const panelClass = duration && duration > 0 ? [...existingClasses, 'snackbar-timed'] : existingClasses;

    const finalConfig: MatSnackBarConfig = {
      verticalPosition: this.getVerticalPosition(),
      ...config,
      ...(panelClass.length > 0 ? {panelClass} : {})
    };

    const ref = this.snackBar.open(message, action, finalConfig);
    const containerEl = this.getContainerElement(ref);
    if (duration && duration > 0) {
      containerEl?.style.setProperty('--snackbar-duration', `${duration}ms`);
    }
    this.attachSwipeToDismiss(ref, containerEl);
    return ref;
  }

  private getVerticalPosition(): MatSnackBarVerticalPosition {
    if (typeof window !== 'undefined' && window.innerWidth <= SnackbarService.MOBILE_BREAKPOINT_PX) {
      return 'top';
    }
    return 'bottom';
  }

  private getContainerElement(ref: MatSnackBarRef<TextOnlySnackBar> | undefined): HTMLElement | undefined {
    const containerInstance = (
      ref as unknown as {
        containerInstance?: {
          _elementRef?: {nativeElement?: HTMLElement};
          elementRef?: {nativeElement?: HTMLElement};
        };
      }
    )?.containerInstance;
    return containerInstance?._elementRef?.nativeElement ?? containerInstance?.elementRef?.nativeElement;
  }

  private attachSwipeToDismiss(ref: MatSnackBarRef<TextOnlySnackBar> | undefined, containerEl?: HTMLElement): void {
    const host = containerEl ?? this.getContainerElement(ref);
    if (!ref || !host || typeof host.addEventListener !== 'function') {
      return;
    }

    const surface = (host.querySelector?.('.mdc-snackbar__surface, .mat-mdc-snackbar-surface') as HTMLElement) ?? host;

    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let isDragging = false;
    let isHorizontalSwipe: boolean | null = null;

    const onTouchStart = (event: TouchEvent): void => {
      if (event.touches.length !== 1) {
        return;
      }
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      currentX = 0;
      isDragging = true;
      isHorizontalSwipe = null;
      surface.style.transition = 'none';
    };

    const onTouchMove = (event: TouchEvent): void => {
      if (!isDragging || event.touches.length !== 1) {
        return;
      }
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;

      if (isHorizontalSwipe === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        isHorizontalSwipe = Math.abs(dx) > Math.abs(dy);
      }

      if (!isHorizontalSwipe) {
        return;
      }

      currentX = dx;
      const width = surface.offsetWidth || 300;
      const opacity = Math.max(0.15, 1 - Math.abs(dx) / (width * 0.9));
      surface.style.transform = `translateX(${dx}px)`;
      surface.style.opacity = `${opacity}`;
    };

    const onTouchEnd = (): void => {
      if (!isDragging) {
        return;
      }
      isDragging = false;

      if (!isHorizontalSwipe) {
        surface.style.transition = '';
        return;
      }

      const width = surface.offsetWidth || 300;
      const threshold = Math.min(80, width * 0.3);

      if (Math.abs(currentX) >= threshold) {
        const direction = currentX >= 0 ? 1 : -1;
        surface.style.transition = 'transform 160ms ease-out, opacity 160ms ease-out';
        surface.style.transform = `translateX(${direction * width}px)`;
        surface.style.opacity = '0';
        ref.dismiss();
      } else {
        surface.style.transition = 'transform 200ms cubic-bezier(0.25, 0.8, 0.25, 1), opacity 200ms ease';
        surface.style.transform = 'translateX(0)';
        surface.style.opacity = '1';
      }
    };

    host.addEventListener('touchstart', onTouchStart, {passive: true});
    host.addEventListener('touchmove', onTouchMove, {passive: true});
    host.addEventListener('touchend', onTouchEnd, {passive: true});
    host.addEventListener('touchcancel', onTouchEnd, {passive: true});

    ref.afterDismissed?.().subscribe(() => {
      host.removeEventListener('touchstart', onTouchStart);
      host.removeEventListener('touchmove', onTouchMove);
      host.removeEventListener('touchend', onTouchEnd);
      host.removeEventListener('touchcancel', onTouchEnd);
    });
  }
}
