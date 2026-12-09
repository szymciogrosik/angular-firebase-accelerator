import {ChangeDetectionStrategy, Component, computed, inject, signal, viewChild} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import {TranslatePipe} from '@ngx-translate/core';
import {MatButtonModule} from '@angular/material/button';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {UserFormComponent} from '../../_shared-components/user-form/user-form.component';
import {SkeletonComponent} from '../../_shared-components/skeleton/skeleton.component';
import {AuthService} from '../../_services/auth/auth.service';
import {getFirebaseAuthErrorKey, isPopupClosedError} from '../../_services/auth/firebase-error.util';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {DialogService} from '../../_services/util/dialog.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {StorageService} from '../../_services/storage/storage.service';
import {ChangePasswordDialogComponent} from '../change-password-dialog/change-password-dialog.component';
import {ChangeEmailDialogComponent} from '../change-email-dialog/change-email-dialog.component';
import {ReauthenticateDialogComponent} from '../reauthenticate-dialog/reauthenticate-dialog.component';
import {ImageCropperData, ImageCropperDialogComponent} from '../image-cropper-dialog/image-cropper-dialog.component';
import {ImagePreviewData, ImagePreviewDialogComponent} from '../image-preview-dialog/image-preview-dialog.component';
import {HasUnsavedChanges} from '../../_services/guard/unsavedChangesGuard';
import {LoggerService} from '../../_services/logger/logger.service';

@Component({
  selector: 'app-profile-details',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    UserFormComponent,
    SkeletonComponent,
    TranslatePipe,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatTooltipModule
  ],
  templateUrl: './profile-details.component.html',
  styleUrl: './profile-details.component.scss'
})
export class ProfileDetailsComponent implements HasUnsavedChanges {
  readonly allowedImageAccept = StorageService.ALLOWED_IMAGE_ACCEPT;
  readonly userFormComponent = viewChild(UserFormComponent);
  private readonly logger = inject(LoggerService);

  private readonly authService = inject(AuthService);
  private readonly userDbService = inject(UserDbService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly dialog = inject(MatDialog);
  private readonly dialogService = inject(DialogService);
  private readonly facade = inject(PublicSettingsFacade);
  private readonly storageService = inject(StorageService);

  readonly user = this.authService.currentUser;
  private readonly isSaving = signal(false);
  readonly isLoading = computed(() => this.authService.isLoading() || this.isSaving());
  readonly allowForProfilePictureChange = this.facade.allowForProfilePictureChange;

  readonly linkedProviders = this.authService.linkedProviders;
  readonly isGoogleLinked = computed(() => this.linkedProviders().includes('google.com'));
  readonly canUnlinkGoogle = computed(() => this.isGoogleLinked() && this.linkedProviders().length > 1);

  hasUnsavedChanges(): boolean {
    return !this.isSaving() && Boolean(this.userFormComponent()?.userForm?.dirty);
  }

  openChangePasswordDialog(): void {
    this.dialog.open(ChangePasswordDialogComponent, {
      width: '450px',
      disableClose: true
    });
  }

  async onFileSelected(event: Event): Promise<void> {
    const currentUser = this.user();
    if (!currentUser) {
      return;
    }

    const file = this.storageService.extractAndValidateFile(event);
    if (!file) {
      return;
    }

    const input = event.target as HTMLInputElement;
    const dialogRef = this.dialog.open(ImageCropperDialogComponent, {
      width: '600px',
      disableClose: true,
      data: {
        imageChangedEvent: event,
        authUserUid: currentUser.uid,
        userDocId: currentUser.id
      } as ImageCropperData
    });

    const photoUrl = await firstValueFrom(dialogRef.afterClosed());
    input.value = '';
    if (photoUrl && currentUser) {
      this.authService.updateLocalUser({photoUrl});
    }
  }

  async onRemovePhoto(): Promise<void> {
    const currentUser = this.user();
    if (!currentUser || !currentUser.photoUrl) return;

    const dialogRef = this.dialogService.openConfirmDialogWithData({
      title: this.translateService.get('profile.photo.removeConfirmTitle'),
      popupType: DialogType.WARNING,
      message: this.translateService.get('profile.photo.removeConfirmMessage'),
      cancelButtonText: this.translateService.get('dialog.cancel'),
      confirmButtonText: this.translateService.get('registeredUsers.details.confirm'),
      icon: 'delete_outline',
      iconColor: 'warn'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) return;

    try {
      this.isSaving.set(true);
      await this.userDbService.update(currentUser.id, {photoUrl: null});
      this.authService.updateLocalUser({photoUrl: null});
      this.snackbarService.success(this.translateService.get('profile.photo.removeSuccess'));
    } catch (error) {
      this.logger.error('Failed to remove profile picture', error);
      this.snackbarService.error(this.translateService.get('profile.photo.removeError'));
    } finally {
      this.isSaving.set(false);
    }
  }

  openPreviewDialog(imageUrl: string): void {
    this.dialog.open(ImagePreviewDialogComponent, {
      panelClass: 'image-preview-dialog-panel',
      data: {imageUrl} as ImagePreviewData
    });
  }

  async onFormSubmit(payload: {firstName: string; lastName: string}): Promise<void> {
    const currentUser = this.user();
    if (!currentUser) return;

    try {
      this.isSaving.set(true);
      await this.userDbService.update(currentUser.id, {
        firstName: payload.firstName,
        lastName: payload.lastName
      });

      this.authService.updateLocalUser({
        firstName: payload.firstName,
        lastName: payload.lastName
      });

      this.snackbarService.success(this.translateService.get('profile.success.update'));
    } catch (error) {
      this.logger.error('Failed to update user', error);
      this.snackbarService.error(this.translateService.get('profile.error.update'));
    } finally {
      this.isSaving.set(false);
    }
  }

  async onDeleteAccount(): Promise<void> {
    const currentUser = this.user();
    if (!currentUser) return;

    const dialogRef = this.dialogService.openConfirmDialogWithData({
      title: this.translateService.get('profile.deleteAccount.confirmTitle'),
      popupType: DialogType.WARNING,
      message: this.translateService.get('profile.deleteAccount.confirmMessage'),
      cancelButtonText: this.translateService.get('dialog.cancel'),
      confirmButtonText: this.translateService.get('profile.deleteAccount.confirmButton'),
      icon: 'delete_forever',
      iconColor: 'warn'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) return;

    try {
      this.isSaving.set(true);
      let result = await this.authService.deleteCurrentUserAccount();
      if (result === 'requires-recent-login') {
        this.isSaving.set(false);
        const reauthRef = this.dialog.open(ReauthenticateDialogComponent, {
          width: '450px',
          disableClose: true
        });
        const reauthenticated = await firstValueFrom(reauthRef.afterClosed());
        if (!reauthenticated) {
          return;
        }
        this.isSaving.set(true);
        result = await this.authService.deleteCurrentUserAccount();
      }

      if (result === 'deleted') {
        this.snackbarService.success(this.translateService.get('profile.deleteAccount.success'));
      } else if (result === 'requires-recent-login') {
        this.snackbarService.error(this.translateService.get('profile.deleteAccount.requiresRecentLogin'));
      } else {
        this.snackbarService.error(this.translateService.get('profile.deleteAccount.error'));
      }
    } finally {
      this.isSaving.set(false);
    }
  }

  openChangeEmailDialog(): void {
    this.dialog.open(ChangeEmailDialogComponent, {
      width: '450px',
      disableClose: true
    });
  }

  async onLinkGoogle(): Promise<void> {
    this.isSaving.set(true);
    try {
      await this.authService.linkGoogleProvider();
      this.snackbarService.success(this.translateService.get('profile.providers.linkSuccess'));
    } catch (error: unknown) {
      if (!isPopupClosedError(error)) {
        this.snackbarService.error(
          this.translateService.get(getFirebaseAuthErrorKey(error, 'profile.providers.linkError'))
        );
      }
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUnlinkGoogle(): Promise<void> {
    if (!this.canUnlinkGoogle()) {
      return;
    }

    const dialogRef = this.dialogService.openConfirmDialogWithData({
      title: this.translateService.get('profile.providers.unlinkConfirmTitle'),
      popupType: DialogType.WARNING,
      message: this.translateService.get('profile.providers.unlinkConfirmMessage'),
      cancelButtonText: this.translateService.get('dialog.cancel'),
      confirmButtonText: this.translateService.get('profile.providers.unlinkConfirmButton'),
      icon: 'link_off',
      iconColor: 'warn'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) {
      return;
    }

    this.isSaving.set(true);
    try {
      await this.authService.unlinkProvider('google.com');
      this.snackbarService.success(this.translateService.get('profile.providers.unlinkSuccess'));
    } catch (error: unknown) {
      this.snackbarService.error(
        this.translateService.get(getFirebaseAuthErrorKey(error, 'profile.providers.unlinkError'))
      );
    } finally {
      this.isSaving.set(false);
    }
  }
}
