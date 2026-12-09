import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import {AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {CustomTranslateService} from '../_services/translate/custom-translate.service';
import {SnackbarService} from '../_services/util/snackbar.service';
import {ActivatedRoute, Router, RouterModule} from '@angular/router';
import {AuthService} from '../_services/auth/auth.service';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import {EmbeddedBrowserPopupComponent} from './embedded-browser-popup/embedded-browser-popup.component';
import {EmbeddedBrowserWarningData} from '../_models/dialog/embedded-browser-warning/embedded-browser-warning-data';
import {CustomValidators} from '../_services/validator/custom-validators';
import {
  getFirebaseAuthErrorCode,
  getFirebaseAuthErrorKey,
  isPopupClosedError
} from '../_services/auth/firebase-error.util';
import {PublicSettingsFacade} from '../_database/settings/public-settings.facade';
import {TranslatePipe} from '@ngx-translate/core';
import {MatCardModule} from '@angular/material/card';
import {MatButtonModule} from '@angular/material/button';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatIconModule} from '@angular/material/icon';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {SkeletonComponent} from '../_shared-components/skeleton/skeleton.component';
import {BrandIconComponent} from '../_shared-components/brand-icon/brand-icon.component';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {AccessRole} from '../_models/user/access-role';
import {firstValueFrom, scan} from 'rxjs';
import {toSignal} from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  standalone: true,
  imports: [
    TranslatePipe,
    MatCardModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatCheckboxModule,
    RouterModule,
    SkeletonComponent,
    BrandIconComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly dialog = inject(MatDialog);
  private readonly publicSettingsFacade = inject(PublicSettingsFacade);

  loginForm: FormGroup = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });
  registerForm: FormGroup = this.formBuilder.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6), CustomValidators.passwordValidator]],
    confirmPassword: ['', [Validators.required]],
    acceptTerms: [false, [Validators.requiredTrue]]
  });
  readonly loading = signal(false);
  readonly submitted = signal(false);
  readonly hidePassword = signal(true);
  readonly hideConfirmPassword = signal(true);
  readonly isRegistrationMode = signal(false);
  private readonly registerPassword = toSignal(this.registerForm.controls['password'].valueChanges, {
    initialValue: ''
  });
  private readonly registerConfirmPassword = toSignal(this.registerForm.controls['confirmPassword'].valueChanges, {
    initialValue: ''
  });
  private readonly authErrorLogoutCount = toSignal(
    this.authService.getAuthErrorLogout().pipe(scan(acc => acc + 1, 0)),
    {initialValue: 0}
  );
  readonly passwordStrength = computed(() => this.calculatePasswordStrength(this.registerPassword() || ''));
  returnUrl = '';

  readonly checkingIfUserIsAlreadyLoggedIn = this.authService.isLoading;
  private readonly destroyRef = inject(DestroyRef);
  private googleSsoCleanup: (() => void) | null = null;

  readonly allowForRegistering = computed(
    () => !this.publicSettingsFacade.maintenanceMode() && this.publicSettingsFacade.allowForRegistering()
  );
  readonly fetchingSettings = computed(() => this.publicSettingsFacade.settings() === undefined);

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        if (this.returnUrl && this.returnUrl !== '/') {
          this.router.navigateByUrl(this.returnUrl);
        } else {
          const isAdmin = user.roles?.includes(AccessRole.ADMIN_PAGE_ACCESS);
          this.router.navigate(['/' + (isAdmin ? RedirectionEnum.ADMIN : RedirectionEnum.HOME)]);
        }
      }
    });

    effect(() => {
      if (this.authErrorLogoutCount() > 0) {
        untracked(() => {
          this.loading.set(false);
          this.loginForm.enable();
          this.registerForm.enable();
        });
      }
    });

    this.destroyRef.onDestroy(() => {
      this.googleSsoCleanup?.();
      this.googleSsoCleanup = null;
    });

    effect(() => {
      this.registerPassword();
      this.registerConfirmPassword();
      untracked(() => this.validateConfirmPasswordMatch());
    });

    const rawReturnUrl = this.route.snapshot.queryParams['returnUrl'];
    this.returnUrl =
      typeof rawReturnUrl === 'string' &&
      rawReturnUrl.startsWith('/') &&
      !rawReturnUrl.startsWith('//') &&
      !rawReturnUrl.startsWith('/' + RedirectionEnum.LOGIN)
        ? rawReturnUrl
        : '/';
  }

  readonly termsRoute = '/' + RedirectionEnum.TERMS;
  readonly privacyRoute = '/' + RedirectionEnum.PRIVACY_POLICY;

  public onTabKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      this.setRegistrationMode(!this.isRegistrationMode());
    }
  }

  private calculatePasswordStrength(password: string): 'none' | 'weak' | 'medium' | 'strong' {
    if (!password) {
      return 'none';
    }
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 2) return 'weak';
    if (score <= 4) return 'medium';
    return 'strong';
  }

  private validateConfirmPasswordMatch(): void {
    const password = this.registerForm.controls['password'].value;
    const confirmControl = this.registerForm.controls['confirmPassword'];
    const confirmPassword = confirmControl.value;
    if (confirmPassword && password !== confirmPassword) {
      confirmControl.setErrors({...confirmControl.errors, mismatched: true});
    } else if (confirmControl.hasError('mismatched')) {
      const rest = {...confirmControl.errors};
      delete rest['mismatched'];
      confirmControl.setErrors(Object.keys(rest).length ? rest : null);
    }
  }

  // convenience getter for easy access to form fields
  get loginFormControls(): {[key: string]: AbstractControl} {
    return this.loginForm.controls;
  }

  get registerFormControls(): {[key: string]: AbstractControl} {
    return this.registerForm.controls;
  }

  setRegistrationMode(isRegister: boolean): void {
    if (this.loading()) return;
    this.isRegistrationMode.set(isRegister);
    this.submitted.set(false);
    this.hidePassword.set(true);
    this.hideConfirmPassword.set(true);
  }

  async onForgotPassword(): Promise<void> {
    const emailControl = this.loginForm.controls['email'];
    emailControl.markAsTouched();
    if (emailControl.invalid) {
      this.snackbarService.openLongSnackBar(this.translateService.get('login.forgotPassword.enterEmail'));
      return;
    }

    const email = (emailControl.value as string)?.trim();
    if (!email) {
      this.snackbarService.openLongSnackBar(this.translateService.get('login.forgotPassword.enterEmail'));
      return;
    }

    try {
      await this.authService.sendPasswordResetLink(email);
      this.snackbarService.openLongSnackBar(this.translateService.get('login.forgotPassword.sent'));
    } catch {
      this.snackbarService.openLongSnackBar(this.translateService.get('login.forgotPassword.error'));
    }
  }

  onSubmitLogin(): void {
    this.submitted.set(true);
    if (this.loginForm.invalid) return;

    const {email, password} = this.loginForm.getRawValue();
    this.loading.set(true);
    this.loginForm.disable();

    this.authService
      .loginWithEmailAndPassword(email, password)
      .then((): void => {
        // success
      })
      .catch((err): void => {
        this.snackbarService.openLongSnackBar(this.resolveAuthErrorMessage(err));
        this.loading.set(false);
        this.loginForm.enable();
      });
  }

  onSubmitRegister(): void {
    this.submitted.set(true);
    this.validateConfirmPasswordMatch();
    if (this.registerForm.invalid) return;

    const {email, password, firstName, lastName} = this.registerForm.getRawValue();
    this.loading.set(true);
    this.registerForm.disable();

    this.authService
      .registerUserWithDetails(email, password, firstName, lastName)
      .then((): void => {
        // success
      })
      .catch((err): void => {
        this.snackbarService.openLongSnackBar(this.resolveAuthErrorMessage(err));
        this.loading.set(false);
        this.registerForm.enable();
      });
  }

  private resolveAuthErrorMessage(err: unknown): string {
    if (getFirebaseAuthErrorCode(err)) {
      return this.translateService.get(getFirebaseAuthErrorKey(err));
    }
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return this.translateService.get('auth.errors.generic');
  }

  protected getErrorMessage(formControlName: string, isRegister: boolean = false): string {
    const control = isRegister ? this.registerFormControls[formControlName] : this.loginFormControls[formControlName];
    if (!control) return '';

    if (control.hasError('required')) {
      return this.translateService.get('login.validation.mandatoryField');
    }
    if (control.hasError('email')) {
      return this.translateService.get('login.validation.invalidEmail');
    }
    if (control.hasError('minlength')) {
      const requiredLength = control.errors?.['minlength']?.requiredLength;
      return this.translateService.get('registration.validation.minLength') + requiredLength;
    }
    if (control.hasError('invalidPasswordSecurity')) {
      return this.translateService.get('registration.validation.invalidPasswordSecurity');
    }
    if (control.hasError('mismatched')) {
      return this.translateService.get('profile.password.mismatch');
    }

    return '';
  }

  protected openPopupIfEmbeddedBrowserOpenOtherwiseOpenPopup(): void {
    const isRegister = this.isRegistrationMode() && this.allowForRegistering();
    if (isRegister) {
      const acceptTermsControl = this.registerFormControls['acceptTerms'];
      acceptTermsControl?.markAsTouched();
      this.submitted.set(true);
      if (acceptTermsControl?.invalid) {
        this.snackbarService.openLongSnackBar(this.translateService.get('login.accept.terms.error'));
        return;
      }
    }

    const isMessengerBrowser = navigator.userAgent.match(/FBAN|FBAV/i);
    if (isMessengerBrowser) {
      this.openWarningPopup();
    } else {
      this.loginGoogleSsoPopup();
    }
  }

  private async openWarningPopup(): Promise<void> {
    const dialogRef = this.dialog.open(EmbeddedBrowserPopupComponent, {
      maxWidth: '600px',
      width: '400px',
      disableClose: true,
      data: new EmbeddedBrowserWarningData('Messenger')
    });

    const result = await firstValueFrom(dialogRef.afterClosed());
    if (result) {
      navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
    }
  }

  private loginGoogleSsoPopup(): void {
    const isRegister = this.isRegistrationMode() && this.allowForRegistering();
    this.loading.set(true);
    if (isRegister) this.registerForm.disable();
    else this.loginForm.disable();

    let settled = false;
    let focusResetTimer: ReturnType<typeof setTimeout> | null = null;

    const resetUi = (): void => {
      this.loading.set(false);
      this.loginForm.enable();
      this.registerForm.enable();
    };

    const cleanup = (): void => {
      window.removeEventListener('focus', onWindowFocus);
      if (focusResetTimer) {
        clearTimeout(focusResetTimer);
        focusResetTimer = null;
      }
      if (this.googleSsoCleanup === cleanup) {
        this.googleSsoCleanup = null;
      }
    };

    const onWindowFocus = (): void => {
      if (settled) return;
      if (focusResetTimer) clearTimeout(focusResetTimer);
      focusResetTimer = setTimeout(() => {
        if (!settled && !this.authService.isLoggedIn()) {
          settled = true;
          cleanup();
          resetUi();
        }
      }, 1500);
    };

    this.googleSsoCleanup?.();
    this.googleSsoCleanup = cleanup;
    window.addEventListener('focus', onWindowFocus);

    this.authService
      .loginWithGoogleSso(isRegister)
      .then((): void => {
        settled = true;
        cleanup();
        // success; leave loading = true so spinner stays until redirection
      })
      .catch((err: unknown): void => {
        const wasAlreadyReset = settled;
        settled = true;
        cleanup();
        if (!isPopupClosedError(err) && !wasAlreadyReset) {
          this.snackbarService.openLongSnackBar(this.resolveAuthErrorMessage(err));
        }
        resetUi();
      });
  }
}
