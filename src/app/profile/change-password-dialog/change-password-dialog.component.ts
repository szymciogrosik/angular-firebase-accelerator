import {ChangeDetectionStrategy, Component, OnInit, inject, signal} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatDialog, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {firstValueFrom} from 'rxjs';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {CustomValidators} from '../../_services/validator/custom-validators';
import {AuthService} from '../../_services/auth/auth.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {LoggerService} from '../../_services/logger/logger.service';
import {ReauthenticateDialogComponent} from '../reauthenticate-dialog/reauthenticate-dialog.component';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {getFirebaseAuthErrorCode, getFirebaseAuthErrorKey} from '../../_services/auth/firebase-error.util';

interface PasswordFormControls {
  password: FormControl<string>;
  confirmPassword: FormControl<string>;
}

@Component({
  selector: 'app-change-password-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslatePipe,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    MatDialogModule
  ],
  templateUrl: './change-password-dialog.component.html',
  styleUrls: ['./change-password-dialog.component.scss']
})
export class ChangePasswordDialogComponent implements OnInit {
  passwordForm!: FormGroup<PasswordFormControls>;
  readonly hidePassword = signal(true);
  readonly hideConfirmPassword = signal(true);
  readonly isLoading = signal(false);
  private readonly logger = inject(LoggerService);

  private dialogRef = inject<MatDialogRef<ChangePasswordDialogComponent>>(MatDialogRef);
  private dialog = inject(MatDialog);
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private translateService = inject(CustomTranslateService);
  private snackbarService = inject(SnackbarService);

  ngOnInit(): void {
    this.passwordForm = this.formBuilder.nonNullable.group({
      password: ['', [Validators.required, Validators.minLength(6), CustomValidators.passwordValidator]],
      confirmPassword: ['', [Validators.required]]
    });
  }

  async onSubmit(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const {password, confirmPassword} = this.passwordForm.getRawValue();
    if (password !== confirmPassword) {
      this.passwordForm.controls.confirmPassword.setErrors({mismatched: true});
      return;
    }

    this.isLoading.set(true);
    try {
      await this.authService.updateAuthPassword(password);
      this.snackbarService.openSnackBar(this.translateService.get('profile.password.success'));
      this.dialogRef.close(true);
    } catch (error: unknown) {
      this.logger.error('Failed to update password', error);
      const code = getFirebaseAuthErrorCode(error);
      if (code === 'auth/requires-recent-login') {
        this.isLoading.set(false);
        this.dialogRef.addPanelClass('dialog-temporarily-hidden');
        try {
          const reauthRef = this.dialog.open(ReauthenticateDialogComponent, {
            width: '450px',
            hasBackdrop: false,
            disableClose: true
          });
          const reauthenticated = await firstValueFrom(reauthRef.afterClosed());
          if (reauthenticated) {
            this.isLoading.set(true);
            try {
              await this.authService.updateAuthPassword(password);
              this.snackbarService.openSnackBar(this.translateService.get('profile.password.success'));
              this.dialogRef.close(true);
              return;
            } catch (retryError) {
              this.logger.error('Failed to update password after reauthentication', retryError);
              this.snackbarService.openLongSnackBar(
                this.translateService.get(getFirebaseAuthErrorKey(retryError, 'profile.password.error'))
              );
            }
          }
        } finally {
          this.dialogRef.removePanelClass('dialog-temporarily-hidden');
        }
      } else {
        this.snackbarService.openLongSnackBar(
          this.translateService.get(getFirebaseAuthErrorKey(error, 'profile.password.error'))
        );
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  getErrorMessage(field: string): string {
    const control = this.passwordForm.get(field);
    if (!control) return '';

    if (control.hasError('required')) return this.translateService.get('registration.validation.mandatoryField');
    if (control.hasError('minlength'))
      return (
        this.translateService.get('registration.validation.minLength') + control.errors?.['minlength'].requiredLength
      );
    if (control.hasError('invalidPasswordSecurity'))
      return this.translateService.get('registration.validation.invalidPasswordSecurity');
    if (control.hasError('mismatched')) return this.translateService.get('profile.password.mismatch');
    return '';
  }
}
