import {Component, OnInit, inject} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatDialog, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {firstValueFrom} from 'rxjs';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {CustomValidators} from '../../_services/validator/custom-validators';
import {AuthService} from '../../_services/auth/auth.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ReauthenticateDialogComponent} from '../reauthenticate-dialog/reauthenticate-dialog.component';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';

@Component({
  selector: 'app-change-password-dialog',
  standalone: true,
  imports: [TranslatePipe, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, MatDialogModule],
  templateUrl: './change-password-dialog.component.html',
  styleUrls: ['./change-password-dialog.component.scss']
})
export class ChangePasswordDialogComponent implements OnInit {
  passwordForm!: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;
  isLoading = false;

  private dialogRef = inject<MatDialogRef<ChangePasswordDialogComponent>>(MatDialogRef);
  private dialog = inject(MatDialog);
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private translateService = inject(CustomTranslateService);
  private snackbarService = inject(SnackbarService);

  ngOnInit(): void {
    this.passwordForm = this.formBuilder.group({
      password: ['', [Validators.required, Validators.minLength(6), CustomValidators.passwordValidator]],
      confirmPassword: ['', [Validators.required]]
    });
  }

  async onSubmit(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const {password, confirmPassword} = this.passwordForm.value;
    if (password !== confirmPassword) {
      this.passwordForm.get('confirmPassword')?.setErrors({mismatched: true});
      return;
    }

    this.isLoading = true;
    try {
      await this.authService.updateAuthPassword(password);
      this.snackbarService.openSnackBar(this.translateService.get('profile.password.success'));
      this.dialogRef.close(true);
    } catch (error: any) {
      console.error(error);
      if (error?.code === 'auth/requires-recent-login') {
        this.isLoading = false;
        this.dialogRef.addPanelClass('dialog-temporarily-hidden');
        try {
          const reauthRef = this.dialog.open(ReauthenticateDialogComponent, {
            width: '450px',
            hasBackdrop: false
          });
          const reauthenticated = await firstValueFrom(reauthRef.afterClosed());
          if (reauthenticated) {
            this.isLoading = true;
            try {
              await this.authService.updateAuthPassword(password);
              this.snackbarService.openSnackBar(this.translateService.get('profile.password.success'));
              this.dialogRef.close(true);
              return;
            } catch (retryError) {
              console.error(retryError);
              this.snackbarService.openLongSnackBar(this.translateService.get('profile.password.error'));
            }
          }
        } finally {
          this.dialogRef.removePanelClass('dialog-temporarily-hidden');
        }
      } else {
        this.snackbarService.openLongSnackBar(this.translateService.get('profile.password.error'));
      }
    } finally {
      this.isLoading = false;
    }
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  getErrorMessage(field: string): string {
    const control = this.passwordForm.get(field);
    if (!control) return '';

    if (control.hasError('required')) return this.translateService.get('registration.validation.mandatoryField');
    if (control.hasError('minlength')) return this.translateService.get('registration.validation.minLength') + control.errors?.['minlength'].requiredLength;
    if (control.hasError('invalidPasswordSecurity')) return this.translateService.get('registration.validation.invalidPasswordSecurity');
    if (control.hasError('mismatched')) return this.translateService.get('profile.password.mismatch');
    return '';
  }
}

