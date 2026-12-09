import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ChangeEmailDialogComponent} from './change-email-dialog.component';

describe('ChangeEmailDialogComponent', () => {
  let component: ChangeEmailDialogComponent;
  let fixture: ComponentFixture<ChangeEmailDialogComponent>;
  let dialogRefMock: {close: ReturnType<typeof vi.fn>};
  let dialogMock: {open: ReturnType<typeof vi.fn>};
  let authServiceMock: {
    currentUser: ReturnType<typeof signal>;
    requestEmailChange: ReturnType<typeof vi.fn>;
  };
  let snackbarMock: {openLongSnackBar: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    dialogRefMock = {close: vi.fn()};
    dialogMock = {open: vi.fn()};
    authServiceMock = {
      currentUser: signal({id: 'u1', uid: 'u1', email: 'old@local.test', firstName: 'Jan', lastName: 'Kowalski'}),
      requestEmailChange: vi.fn().mockResolvedValue(undefined)
    };
    snackbarMock = {openLongSnackBar: vi.fn()};

    await TestBed.configureTestingModule({
      imports: [ChangeEmailDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: dialogRefMock},
        {provide: MatDialog, useValue: dialogMock},
        {provide: AuthService, useValue: authServiceMock},
        {provide: SnackbarService, useValue: snackbarMock},
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}}
      ]
    })
      .overrideProvider(MatDialog, {useValue: dialogMock})
      .compileComponents();

    fixture = TestBed.createComponent(ChangeEmailDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should close dialog with false on cancel', () => {
    component.onCancel();
    expect(dialogRefMock.close).toHaveBeenCalledWith(false);
  });

  it('should not submit when form is invalid', async () => {
    component.emailForm.controls.email.setValue('not-an-email');
    await component.onSubmit();
    expect(authServiceMock.requestEmailChange).not.toHaveBeenCalled();
  });

  it('should show sameEmail snackbar when new email matches current email', async () => {
    component.emailForm.controls.email.setValue('old@local.test');
    await component.onSubmit();

    expect(authServiceMock.requestEmailChange).not.toHaveBeenCalled();
    expect(snackbarMock.openLongSnackBar).toHaveBeenCalledWith('profile.emailChange.sameEmail');
  });

  it('should request email change and close dialog on success', async () => {
    component.emailForm.controls.email.setValue('new@local.test');
    await component.onSubmit();

    expect(authServiceMock.requestEmailChange).toHaveBeenCalledWith('new@local.test');
    expect(snackbarMock.openLongSnackBar).toHaveBeenCalledWith('profile.emailChange.verificationSent');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('should open reauthenticate dialog and retry on auth/requires-recent-login', async () => {
    authServiceMock.requestEmailChange
      .mockRejectedValueOnce({code: 'auth/requires-recent-login'})
      .mockResolvedValueOnce(undefined);
    dialogMock.open.mockReturnValue({afterClosed: () => of(true)});

    component.emailForm.controls.email.setValue('new@local.test');
    await component.onSubmit();

    expect(dialogMock.open).toHaveBeenCalled();
    expect(authServiceMock.requestEmailChange).toHaveBeenCalledTimes(2);
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('should not retry when reauthenticate dialog is cancelled', async () => {
    authServiceMock.requestEmailChange.mockRejectedValueOnce({code: 'auth/requires-recent-login'});
    dialogMock.open.mockReturnValue({afterClosed: () => of(false)});

    component.emailForm.controls.email.setValue('new@local.test');
    await component.onSubmit();

    expect(authServiceMock.requestEmailChange).toHaveBeenCalledTimes(1);
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should show error snackbar on generic failure', async () => {
    authServiceMock.requestEmailChange.mockRejectedValueOnce(new Error('network error'));

    component.emailForm.controls.email.setValue('new@local.test');
    await component.onSubmit();

    expect(snackbarMock.openLongSnackBar).toHaveBeenCalledWith('profile.emailChange.error');
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });
});
