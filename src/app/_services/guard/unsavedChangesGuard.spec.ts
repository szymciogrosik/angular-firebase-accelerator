import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, RouterStateSnapshot} from '@angular/router';
import {firstValueFrom, isObservable, of} from 'rxjs';
import {DialogType} from '../../_models/dialog/dialog-type';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from '../util/dialog.service';
import {HasUnsavedChanges, unsavedChangesGuard} from './unsavedChangesGuard';

describe('unsavedChangesGuard', () => {
  let dialogServiceMock: {openConfirmDialogWithData: ReturnType<typeof vi.fn>};
  let translateServiceMock: {get: ReturnType<typeof vi.fn>};
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    dialogServiceMock = {
      openConfirmDialogWithData: vi.fn()
    };
    translateServiceMock = {
      get: vi.fn((key: string) => key)
    };

    TestBed.configureTestingModule({
      providers: [
        {provide: DialogService, useValue: dialogServiceMock},
        {provide: CustomTranslateService, useValue: translateServiceMock}
      ]
    });
  });

  it('should allow navigation immediately when there are no unsaved changes', () => {
    const component: HasUnsavedChanges = {hasUnsavedChanges: () => false};

    const result = TestBed.runInInjectionContext(() => unsavedChangesGuard(component, route, state, state));

    expect(result).toBe(true);
    expect(dialogServiceMock.openConfirmDialogWithData).not.toHaveBeenCalled();
  });

  it('should open confirmation dialog and allow navigation when user confirms', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({
      afterClosed: () => of(true)
    });
    const component: HasUnsavedChanges = {hasUnsavedChanges: () => true};

    const result = TestBed.runInInjectionContext(() => unsavedChangesGuard(component, route, state, state));

    expect(dialogServiceMock.openConfirmDialogWithData).toHaveBeenCalledWith({
      title: 'guard.unsavedChanges.title',
      message: 'guard.unsavedChanges.message',
      popupType: DialogType.WARNING,
      icon: 'edit_note',
      iconColor: 'warn',
      cancelButtonText: 'guard.unsavedChanges.stay',
      confirmButtonText: 'guard.unsavedChanges.leave'
    });
    expect(isObservable(result)).toBe(true);
    if (isObservable(result)) {
      expect(await firstValueFrom(result)).toBe(true);
    }
  });

  it('should block navigation when user cancels confirmation dialog', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({
      afterClosed: () => of(false)
    });
    const component: HasUnsavedChanges = {hasUnsavedChanges: () => true};

    const result = TestBed.runInInjectionContext(() => unsavedChangesGuard(component, route, state, state));

    expect(isObservable(result)).toBe(true);
    if (isObservable(result)) {
      expect(await firstValueFrom(result)).toBe(false);
    }
  });
});
