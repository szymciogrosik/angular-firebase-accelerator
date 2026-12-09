import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AuthService} from '../../_services/auth/auth.service';
import {StorageService} from '../../_services/storage/storage.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {DialogService} from '../../_services/util/dialog.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ProfileDetailsComponent} from './profile-details.component';

describe('ProfileDetailsComponent', () => {
  let component: ProfileDetailsComponent;
  let fixture: ComponentFixture<ProfileDetailsComponent>;
  let userDbMock: {update: ReturnType<typeof vi.fn>};
  let authServiceMock: {
    currentUser: ReturnType<typeof signal>;
    isLoading: ReturnType<typeof signal<boolean>>;
    linkedProviders: ReturnType<typeof signal<string[]>>;
    hasPasswordProvider: ReturnType<typeof signal<boolean>>;
    hasGoogleProvider: ReturnType<typeof signal<boolean>>;
    updateLocalUser: ReturnType<typeof vi.fn>;
    deleteCurrentUserAccount: ReturnType<typeof vi.fn>;
    linkGoogleProvider: ReturnType<typeof vi.fn>;
    unlinkProvider: ReturnType<typeof vi.fn>;
  };
  let snackbarMock: {success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>};
  let dialogServiceMock: {openConfirmDialogWithData: ReturnType<typeof vi.fn>};
  let matDialogMock: {open: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    userDbMock = {update: vi.fn().mockResolvedValue(undefined)};
    authServiceMock = {
      currentUser: signal({
        id: 'u1',
        uid: 'u1',
        email: 'test@local.test',
        firstName: 'Jan',
        lastName: 'Kowalski',
        photoUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.png'
      }),
      isLoading: signal(false),
      linkedProviders: signal(['password']),
      hasPasswordProvider: signal(true),
      hasGoogleProvider: signal(false),
      updateLocalUser: vi.fn(),
      deleteCurrentUserAccount: vi.fn().mockResolvedValue('deleted'),
      linkGoogleProvider: vi.fn().mockResolvedValue(undefined),
      unlinkProvider: vi.fn().mockResolvedValue(undefined)
    };
    snackbarMock = {success: vi.fn(), error: vi.fn()};
    dialogServiceMock = {openConfirmDialogWithData: vi.fn()};
    matDialogMock = {open: vi.fn()};

    await TestBed.configureTestingModule({
      imports: [ProfileDetailsComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: AuthService, useValue: authServiceMock},
        {
          provide: PublicSettingsFacade,
          useValue: {
            allowForRegistering: signal(true),
            requireEmailVerification: signal(false),
            allowForProfilePictureChange: signal(true)
          }
        },
        {provide: UserDbService, useValue: userDbMock},
        {provide: StorageService, useValue: {uploadAvatar: vi.fn(), extractAndValidateFile: vi.fn()}},
        {provide: SnackbarService, useValue: snackbarMock},
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}},
        {provide: DialogService, useValue: dialogServiceMock},
        {provide: MatDialog, useValue: matDialogMock}
      ]
    })
      .overrideProvider(MatDialog, {useValue: matDialogMock})
      .compileComponents();

    fixture = TestBed.createComponent(ProfileDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should update user and show success snackbar on onFormSubmit', async () => {
    await component.onFormSubmit({firstName: 'Adam', lastName: 'Nowak'});

    expect(userDbMock.update).toHaveBeenCalledWith('u1', {firstName: 'Adam', lastName: 'Nowak'});
    expect(authServiceMock.updateLocalUser).toHaveBeenCalledWith({firstName: 'Adam', lastName: 'Nowak'});
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.success.update');
  });

  it('should show error snackbar when onFormSubmit fails', async () => {
    userDbMock.update.mockRejectedValueOnce(new Error('network error'));

    await component.onFormSubmit({firstName: 'Adam', lastName: 'Nowak'});

    expect(snackbarMock.error).toHaveBeenCalledWith('profile.error.update');
  });

  it('should remove profile photo when confirmed', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({afterClosed: () => of(true)});

    await component.onRemovePhoto();

    expect(userDbMock.update).toHaveBeenCalledWith('u1', {photoUrl: null});
    expect(authServiceMock.updateLocalUser).toHaveBeenCalledWith({photoUrl: null});
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.photo.removeSuccess');
  });

  it('should not remove profile photo when cancelled', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({afterClosed: () => of(false)});

    await component.onRemovePhoto();

    expect(userDbMock.update).not.toHaveBeenCalled();
  });

  it('should delete account directly when confirmed', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({afterClosed: () => of(true)});

    await component.onDeleteAccount();

    expect(authServiceMock.deleteCurrentUserAccount).toHaveBeenCalledTimes(1);
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.deleteAccount.success');
  });

  it('should open reauthenticate dialog and retry account deletion when requires-recent-login', async () => {
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({afterClosed: () => of(true)});
    authServiceMock.deleteCurrentUserAccount
      .mockResolvedValueOnce('requires-recent-login')
      .mockResolvedValueOnce('deleted');
    matDialogMock.open.mockReturnValue({afterClosed: () => of(true)});

    await component.onDeleteAccount();

    expect(matDialogMock.open).toHaveBeenCalled();
    expect(authServiceMock.deleteCurrentUserAccount).toHaveBeenCalledTimes(2);
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.deleteAccount.success');
  });

  it('should link Google provider and show success snackbar', async () => {
    await component.onLinkGoogle();

    expect(authServiceMock.linkGoogleProvider).toHaveBeenCalledTimes(1);
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.providers.linkSuccess');
  });

  it('should unlink Google provider when multiple providers are linked and confirmed', async () => {
    authServiceMock.linkedProviders.set(['password', 'google.com']);
    dialogServiceMock.openConfirmDialogWithData.mockReturnValue({afterClosed: () => of(true)});

    await component.onUnlinkGoogle();

    expect(authServiceMock.unlinkProvider).toHaveBeenCalledWith('google.com');
    expect(snackbarMock.success).toHaveBeenCalledWith('profile.providers.unlinkSuccess');
  });

  it('should not unlink Google provider when it is the only provider', async () => {
    authServiceMock.linkedProviders.set(['google.com']);

    await component.onUnlinkGoogle();

    expect(dialogServiceMock.openConfirmDialogWithData).not.toHaveBeenCalled();
    expect(authServiceMock.unlinkProvider).not.toHaveBeenCalled();
  });

  it('should open password, email, and image preview dialogs', () => {
    component.openChangePasswordDialog();
    component.openChangeEmailDialog();
    component.openPreviewDialog('https://res.cloudinary.com/demo/image/upload/avatar.png');

    expect(matDialogMock.open).toHaveBeenCalledTimes(3);
  });
});
