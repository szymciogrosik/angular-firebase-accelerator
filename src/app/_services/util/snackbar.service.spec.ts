import {TestBed} from '@angular/core/testing';
import {SnackbarService} from './snackbar.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {CustomTranslateService} from '../translate/custom-translate.service';

describe('SnackbarService', () => {
  let service: SnackbarService;
  let mockSnackBar: any;
  let mockTranslateService: any;

  beforeEach(() => {
    mockSnackBar = {
      open: vi.fn().mockName('MatSnackBar.open')
    };
    mockTranslateService = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    mockTranslateService.get.mockReturnValue('Dismiss');

    TestBed.configureTestingModule({
      providers: [
        SnackbarService,
        {provide: MatSnackBar, useValue: mockSnackBar},
        {provide: CustomTranslateService, useValue: mockTranslateService}
      ]
    });

    service = TestBed.inject(SnackbarService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should open custom snackbar with specified parameters', () => {
    service.openCustomSnackBar('Custom message', 'OK', 1234);
    expect(mockSnackBar.open).toHaveBeenCalledWith('Custom message', 'OK', {
      verticalPosition: 'bottom',
      duration: 1234,
      panelClass: ['snackbar-timed']
    });
  });

  it('should open standard snackbar with medium duration', () => {
    service.openSnackBar('Standard message');
    expect(mockTranslateService.get).toHaveBeenCalledWith(SnackbarService.DISMISS_ACTION);
    expect(mockSnackBar.open).toHaveBeenCalledWith('Standard message', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.MEDIUM_DURATION,
      panelClass: ['snackbar-timed']
    });
  });

  it('should open short snackbar with short duration', () => {
    service.openShortSnackBar('Short message');
    expect(mockSnackBar.open).toHaveBeenCalledWith('Short message', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.SHORT_DURATION,
      panelClass: ['snackbar-timed']
    });
  });

  it('should open long snackbar with long duration', () => {
    service.openLongSnackBar('Long message');
    expect(mockSnackBar.open).toHaveBeenCalledWith('Long message', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.LONG_DURATION,
      panelClass: ['snackbar-timed']
    });
  });

  it('should open forever snackbar without duration', () => {
    service.openForeverSnackBar('Forever message');
    expect(mockSnackBar.open).toHaveBeenCalledWith('Forever message', 'Dismiss', {
      verticalPosition: 'bottom'
    });
  });

  it('should open forever snackbar with custom action and invoke onAction callback', () => {
    const actionCallback = vi.fn();
    let actionSubscriber: (() => void) | undefined;
    mockSnackBar.open.mockReturnValue({
      onAction: () => ({
        subscribe: (cb: () => void) => {
          actionSubscriber = cb;
        }
      })
    });

    service.openForeverSnackBar('Update ready', 'Reload', actionCallback);
    expect(mockSnackBar.open).toHaveBeenCalledWith('Update ready', 'Reload', {
      verticalPosition: 'bottom'
    });

    actionSubscriber?.();
    expect(actionCallback).toHaveBeenCalledTimes(1);
  });

  it('should open success snackbar with polite politeness and success panelClass', () => {
    service.success('Saved!');
    expect(mockSnackBar.open).toHaveBeenCalledWith('Saved!', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.SHORT_DURATION,
      panelClass: ['snackbar-success', 'snackbar-timed'],
      politeness: 'polite'
    });
  });

  it('should open error snackbar with assertive politeness and error panelClass', () => {
    service.error('Failed!');
    expect(mockSnackBar.open).toHaveBeenCalledWith('Failed!', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.MEDIUM_DURATION,
      panelClass: ['snackbar-error', 'snackbar-timed'],
      politeness: 'assertive'
    });
  });

  it('should open warning snackbar with polite politeness and warning panelClass', () => {
    service.warning('Careful!', 3000);
    expect(mockSnackBar.open).toHaveBeenCalledWith('Careful!', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: 3000,
      panelClass: ['snackbar-warning', 'snackbar-timed'],
      politeness: 'polite'
    });
  });

  it('should open info snackbar with polite politeness and info panelClass', () => {
    service.info('FYI');
    expect(mockSnackBar.open).toHaveBeenCalledWith('FYI', 'Dismiss', {
      verticalPosition: 'bottom',
      duration: SnackbarService.SHORT_DURATION,
      panelClass: ['snackbar-info', 'snackbar-timed'],
      politeness: 'polite'
    });
  });

  it('should position snackbar at the bottom on mobile viewports', () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', {configurable: true, value: 390});
    try {
      service.info('Mobile notice');
      expect(mockSnackBar.open).toHaveBeenCalledWith('Mobile notice', 'Dismiss', {
        verticalPosition: 'bottom',
        duration: SnackbarService.SHORT_DURATION,
        panelClass: ['snackbar-info', 'snackbar-timed'],
        politeness: 'polite'
      });
    } finally {
      Object.defineProperty(window, 'innerWidth', {configurable: true, value: originalWidth});
    }
  });

  it('should set --snackbar-duration CSS variable on timed snackbar container', () => {
    const setProperty = vi.fn();
    mockSnackBar.open.mockReturnValue({
      containerInstance: {
        _elementRef: {
          nativeElement: {style: {setProperty}}
        }
      }
    });

    service.success('Saved!', 4200);
    expect(setProperty).toHaveBeenCalledWith('--snackbar-duration', '4200ms');
  });

  it('should dismiss snackbar on horizontal touch swipe exceeding threshold', () => {
    const host = document.createElement('div');
    const surface = document.createElement('div');
    surface.className = 'mdc-snackbar__surface';
    host.appendChild(surface);

    const dismiss = vi.fn();
    mockSnackBar.open.mockReturnValue({
      dismiss,
      afterDismissed: () => ({subscribe: vi.fn()}),
      containerInstance: {
        _elementRef: {nativeElement: host}
      }
    });

    service.info('Swipe me');

    const createTouchEvent = (type: string, clientX: number, clientY = 0) => {
      const event = new Event(type);
      Object.defineProperty(event, 'touches', {value: [{clientX, clientY}]});
      return event;
    };

    host.dispatchEvent(createTouchEvent('touchstart', 0, 0));
    host.dispatchEvent(createTouchEvent('touchmove', 120, 4));
    host.dispatchEvent(new Event('touchend'));

    expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
