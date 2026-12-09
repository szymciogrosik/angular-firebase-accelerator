import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ChangePasswordDialogComponent} from './change-password-dialog.component';

describe('ChangePasswordDialogComponent', () => {
  let component: ChangePasswordDialogComponent;
  let fixture: ComponentFixture<ChangePasswordDialogComponent>;
  let dialogRefMock: {
    close: ReturnType<typeof vi.fn>;
    addPanelClass: ReturnType<typeof vi.fn>;
    removePanelClass: ReturnType<typeof vi.fn>;
  };
  let dialogMock: {open: ReturnType<typeof vi.fn>};
  let authServiceMock: {updateAuthPassword: ReturnType<typeof vi.fn>};
  let snackbarMock: {openSnackBar: ReturnType<typeof vi.fn>; openLongSnackBar: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    dialogRefMock = {close: vi.fn(), addPanelClass: vi.fn(), removePanelClass: vi.fn()};
    dialogMock = {open: vi.fn()};
    authServiceMock = {updateAuthPassword: vi.fn().mockResolvedValue(undefined)};
    snackbarMock = {openSnackBar: vi.fn(), openLongSnackBar: vi.fn()};

    await TestBed.configureTestingModule({
      imports: [ChangePasswordDialogComponent],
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

    fixture = TestBed.createComponent(ChangePasswordDialogComponent);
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
    component.passwordForm.setValue({password: '123', confirmPassword: '123'});
    await component.onSubmit();
    expect(authServiceMock.updateAuthPassword).not.toHaveBeenCalled();
  });

  it('should set mismatched error when passwords do not match', async () => {
    component.passwordForm.setValue({password: 'StrongPass1!', confirmPassword: 'OtherPass1!'});
    await component.onSubmit();

    expect(component.passwordForm.controls.confirmPassword.hasError('mismatched')).toBe(true);
    expect(authServiceMock.updateAuthPassword).not.toHaveBeenCalled();
  });

  it('should update password and close dialog on success', async () => {
    component.passwordForm.setValue({password: 'StrongPass1!', confirmPassword: 'StrongPass1!'});
    await component.onSubmit();

    expect(authServiceMock.updateAuthPassword).toHaveBeenCalledWith('StrongPass1!');
    expect(snackbarMock.openSnackBar).toHaveBeenCalledWith('profile.password.success');
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('should reauthenticate and retry on auth/requires-recent-login', async () => {
    authServiceMock.updateAuthPassword
      .mockRejectedValueOnce({code: 'auth/requires-recent-login'})
      .mockResolvedValueOnce(undefined);
    dialogMock.open.mockReturnValue({afterClosed: () => of(true)});

    component.passwordForm.setValue({password: 'StrongPass1!', confirmPassword: 'StrongPass1!'});
    await component.onSubmit();

    expect(dialogRefMock.addPanelClass).toHaveBeenCalledWith('dialog-temporarily-hidden');
    expect(dialogRefMock.removePanelClass).toHaveBeenCalledWith('dialog-temporarily-hidden');
    expect(authServiceMock.updateAuthPassword).toHaveBeenCalledTimes(2);
    expect(dialogRefMock.close).toHaveBeenCalledWith(true);
  });

  it('should show error snackbar on generic failure', async () => {
    authServiceMock.updateAuthPassword.mockRejectedValueOnce(new Error('failed'));

    component.passwordForm.setValue({password: 'StrongPass1!', confirmPassword: 'StrongPass1!'});
    await component.onSubmit();

    expect(snackbarMock.openLongSnackBar).toHaveBeenCalledWith('profile.password.error');
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('should return appropriate validation messages from getErrorMessage()', () => {
    component.passwordForm.controls.password.setValue('');
    expect(component.getErrorMessage('password')).toBe('registration.validation.mandatoryField');

    component.passwordForm.controls.password.setValue('123');
    expect(component.getErrorMessage('password')).toContain('registration.validation.minLength');

    component.passwordForm.controls.confirmPassword.setErrors({mismatched: true});
    expect(component.getErrorMessage('confirmPassword')).toBe('profile.password.mismatch');

    expect(component.getErrorMessage('nonexistent')).toBe('');
  });
});
