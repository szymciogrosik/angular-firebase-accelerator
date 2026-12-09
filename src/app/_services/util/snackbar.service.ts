import {Injectable, inject} from '@angular/core';
import {MatSnackBar, MatSnackBarConfig, MatSnackBarRef, TextOnlySnackBar} from '@angular/material/snack-bar';
import {CustomTranslateService} from '../translate/custom-translate.service';

@Injectable({
  providedIn: 'root'
})
export class SnackbarService {
  static SHORT_DURATION: number = 5000;
  static MEDIUM_DURATION: number = 7500;
  static LONG_DURATION: number = 20000;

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
    const ref = this.snackBar.open(message, action ?? this.translateService.get(SnackbarService.DISMISS_ACTION));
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
      ...config,
      ...(panelClass.length > 0 ? {panelClass} : {})
    };

    const ref = this.snackBar.open(message, action, finalConfig);
    if (duration && duration > 0) {
      const containerInstance = (
        ref as unknown as {
          containerInstance?: {
            _elementRef?: {nativeElement?: HTMLElement};
            elementRef?: {nativeElement?: HTMLElement};
          };
        }
      )?.containerInstance;
      const containerEl = containerInstance?._elementRef?.nativeElement ?? containerInstance?.elementRef?.nativeElement;
      containerEl?.style.setProperty('--snackbar-duration', `${duration}ms`);
    }
    return ref;
  }
}
