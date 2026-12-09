import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideZonelessChangeDetection} from '@angular/core';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {ReauthenticateDialogComponent, ReauthenticateDialogData} from './reauthenticate-dialog.component';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';

describe('ReauthenticateDialogComponent', () => {
  let component: ReauthenticateDialogComponent;
  let fixture: ComponentFixture<ReauthenticateDialogComponent>;
  let mockDialogRef: any;
  let mockAuthService: any;
  let mockTranslateService: any;

  function createComponent(data: ReauthenticateDialogData | null = null) {
    mockDialogRef = {
      close: vi.fn().mockName('MatDialogRef.close')
    };
    mockAuthService = {
      getAuthProviderId: vi.fn().mockName('AuthService.getAuthProviderId'),
      reauthenticateWithPassword: vi.fn().mockName('AuthService.reauthenticateWithPassword'),
      reauthenticateWithGoogle: vi.fn().mockName('AuthService.reauthenticateWithGoogle')
    };
    mockAuthService.getAuthProviderId.mockReturnValue('password');
    mockAuthService.reauthenticateWithPassword.mockResolvedValue();
    mockAuthService.reauthenticateWithGoogle.mockResolvedValue();

    mockTranslateService = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    mockTranslateService.get.mockImplementation((key: string) => key);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ReauthenticateDialogComponent, NoopAnimationsModule],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: mockDialogRef},
        {provide: MAT_DIALOG_DATA, useValue: data},
        {provide: AuthService, useValue: mockAuthService},
        {provide: CustomTranslateService, useValue: mockTranslateService}
      ]
    });

    fixture = TestBed.createComponent(ReauthenticateDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should create with password provider by default', () => {
    createComponent();
    expect(component).toBeTruthy();
    expect(component.isGoogleProvider).toBe(false);
  });

  it('should close with false on cancel', () => {
    createComponent();
    component.onCancel();
    expect(mockDialogRef.close).toHaveBeenCalledWith(false);
  });

  it('should not submit when password is empty', async () => {
    createComponent();
    await component.onPasswordSubmit();
    expect(mockAuthService.reauthenticateWithPassword).not.toHaveBeenCalled();
    expect(component.passwordForm.controls.password.touched).toBe(true);
  });

  it('should reauthenticate with password and close with true on success', async () => {
    createComponent();
    component.passwordForm.controls.password.setValue('Secret123!');
    await component.onPasswordSubmit();
    expect(mockAuthService.reauthenticateWithPassword).toHaveBeenCalledWith('Secret123!');
    expect(mockDialogRef.close).toHaveBeenCalledWith(true);
  });

  it('should display wrong password error on auth/wrong-password', async () => {
    createComponent();
    mockAuthService.reauthenticateWithPassword.mockRejectedValue({code: 'auth/wrong-password'});
    component.passwordForm.controls.password.setValue('WrongPass');
    await component.onPasswordSubmit();
    expect(component.errorMessage()).toBe('auth.errors.invalidCredential');
    expect(mockDialogRef.close).not.toHaveBeenCalled();
  });

  it('should reauthenticate with Google when providerId is google.com', async () => {
    createComponent({providerId: 'google.com'});
    expect(component.isGoogleProvider).toBe(true);
    await component.onGoogleReauth();
    expect(mockAuthService.reauthenticateWithGoogle).toHaveBeenCalled();
    expect(mockDialogRef.close).toHaveBeenCalledWith(true);
  });

  it('should ignore popup-closed-by-user error on Google reauth', async () => {
    createComponent({providerId: 'google.com'});
    mockAuthService.reauthenticateWithGoogle.mockRejectedValue({code: 'auth/popup-closed-by-user'});
    await component.onGoogleReauth();
    expect(component.errorMessage()).toBeNull();
    expect(mockDialogRef.close).not.toHaveBeenCalled();
  });
});
