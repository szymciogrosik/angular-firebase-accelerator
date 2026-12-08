import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {TranslatePipe} from '@ngx-translate/core';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';

export interface ReauthenticateDialogData {
  providerId?: string;
}

@Component({
  selector: 'app-reauthenticate-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslatePipe,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule
  ],
  templateUrl: './reauthenticate-dialog.component.html',
  styleUrl: './reauthenticate-dialog.component.scss'
})
export class ReauthenticateDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<ReauthenticateDialogComponent, boolean>>(MatDialogRef);
  private readonly data = inject<ReauthenticateDialogData | null>(MAT_DIALOG_DATA, {optional: true});
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly translateService = inject(CustomTranslateService);

  readonly providerId: string = this.data?.providerId || this.authService.getAuthProviderId();
  readonly isGoogleProvider = this.providerId === 'google.com';

  readonly hidePassword = signal(true);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly passwordForm = this.formBuilder.nonNullable.group({
    password: ['', [Validators.required]]
  });

  togglePasswordVisibility(): void {
    this.hidePassword.update(value => !value);
  }

  async onPasswordSubmit(): Promise<void> {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.reauthenticateWithPassword(this.passwordForm.controls.password.value);
      this.dialogRef.close(true);
    } catch (error: any) {
      if (error?.code === 'auth/wrong-password' || error?.code === 'auth/invalid-credential') {
        this.errorMessage.set(this.translateService.get('reauth.error.wrongPassword'));
      } else {
        this.errorMessage.set(this.translateService.get('reauth.error.generic'));
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  async onGoogleReauth(): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    try {
      await this.authService.reauthenticateWithGoogle();
      this.dialogRef.close(true);
    } catch (error: any) {
      if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
        return;
      }
      this.errorMessage.set(this.translateService.get('reauth.error.generic'));
    } finally {
      this.isLoading.set(false);
    }
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
