import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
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
  };
  let snackbarMock: {success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    userDbMock = {update: vi.fn().mockResolvedValue(undefined)};
    authServiceMock = {
      currentUser: signal({id: 'u1', uid: 'u1', email: 'test@local.test', firstName: 'Jan', lastName: 'Kowalski'}),
      isLoading: signal(false),
      linkedProviders: signal(['password']),
      hasPasswordProvider: signal(true),
      hasGoogleProvider: signal(false),
      updateLocalUser: vi.fn()
    };
    snackbarMock = {success: vi.fn(), error: vi.fn()};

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
        {provide: StorageService, useValue: {uploadAvatar: vi.fn()}},
        {provide: SnackbarService, useValue: snackbarMock},
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}},
        {provide: DialogService, useValue: {openConfirmDialogWithData: vi.fn()}},
        {provide: MatDialog, useValue: {open: vi.fn()}}
      ]
    }).compileComponents();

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
});
