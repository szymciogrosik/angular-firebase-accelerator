import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatDialog, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {TranslatePipe} from '@ngx-translate/core';
import {firstValueFrom} from 'rxjs';
import {AuthService} from '../../_services/auth/auth.service';
import {getFirebaseAuthErrorCode, getFirebaseAuthErrorKey} from '../../_services/auth/firebase-error.util';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ReauthenticateDialogComponent} from '../reauthenticate-dialog/reauthenticate-dialog.component';

@Component({
  selector: 'app-change-email-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './change-email-dialog.component.html',
  styleUrls: ['./change-email-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChangeEmailDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<ChangeEmailDialogComponent>);
  private readonly dialog = inject(MatDialog);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);

  readonly isLoading = signal(false);

  readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]]
  });

  onCancel(): void {
    this.dialogRef.close(false);
  }

  async onSubmit(): Promise<void> {
    this.emailForm.markAllAsTouched();
    if (this.emailForm.invalid) {
      return;
    }

    const newEmail = this.emailForm.controls.email.value.trim();
    if (newEmail === this.authService.currentUser()?.email) {
      this.snackbarService.openLongSnackBar(this.translateService.get('profile.emailChange.sameEmail'));
      return;
    }

    this.isLoading.set(true);
    try {
      await this.authService.requestEmailChange(newEmail);
      this.snackbarService.openLongSnackBar(this.translateService.get('profile.emailChange.verificationSent'));
      this.dialogRef.close(true);
    } catch (error: unknown) {
      if (getFirebaseAuthErrorCode(error) === 'auth/requires-recent-login') {
        this.isLoading.set(false);
        const reauthRef = this.dialog.open(ReauthenticateDialogComponent, {width: '450px', disableClose: true});
        const reauthenticated = await firstValueFrom(reauthRef.afterClosed());
        if (!reauthenticated) {
          return;
        }
        this.isLoading.set(true);
        try {
          await this.authService.requestEmailChange(newEmail);
          this.snackbarService.openLongSnackBar(this.translateService.get('profile.emailChange.verificationSent'));
          this.dialogRef.close(true);
          return;
        } catch (retryError: unknown) {
          this.snackbarService.openLongSnackBar(
            this.translateService.get(getFirebaseAuthErrorKey(retryError, 'profile.emailChange.error'))
          );
          return;
        }
      }
      this.snackbarService.openLongSnackBar(
        this.translateService.get(getFirebaseAuthErrorKey(error, 'profile.emailChange.error'))
      );
    } finally {
      this.isLoading.set(false);
    }
  }
}
