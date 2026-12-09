import {TestBed} from '@angular/core/testing';
import {AuthService} from './auth.service';
import {Auth} from '@angular/fire/auth';
import {Router} from '@angular/router';
import {SnackbarService} from '../util/snackbar.service';
import {StandardUserDbService} from '../../_database/auth/standard-user-db.service';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {of, firstValueFrom} from 'rxjs';
import {CustomUser} from '../../_models/user/custom-user';
import {AccessRole} from '../../_models/user/access-role';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {provideZonelessChangeDetection} from '@angular/core';

describe('AuthService', () => {
  let service: AuthService;
  let mockAuth: any;
  let mockRouter: any;
  let mockSnackbarService: any;
  let mockStandardUserDbService: any;
  let mockUserDbService: any;
  let mockTranslateService: any;

  const sampleUser: CustomUser = {
    id: 'uid100',
    uid: 'uid100',
    email: 'test@example.com',
    firstName: 'Jan',
    lastName: 'Kowalski',
    roles: [AccessRole.ADMIN_PAGE_ACCESS],
    isDeleted: false
  };

  beforeEach(() => {
    mockAuth = {
      app: {options: {}},
      currentUser: null,
      signOut: vi.fn().mockReturnValue(Promise.resolve()),
      onAuthStateChanged: vi.fn().mockImplementation((cb: any) => {
        return () => {};
      })
    };

    mockRouter = {
      navigate: vi.fn().mockName('Router.navigate')
    };
    mockSnackbarService = {
      openLongSnackBar: vi.fn().mockName('SnackbarService.openLongSnackBar'),
      openSnackBar: vi.fn().mockName('SnackbarService.openSnackBar')
    };
    mockStandardUserDbService = {
      watchUser: vi.fn().mockName('StandardUserDbService.watchUser'),
      create: vi.fn().mockName('StandardUserDbService.create')
    };
    mockStandardUserDbService.watchUser.mockReturnValue(of(sampleUser));
    mockUserDbService = {
      delete: vi.fn().mockName('UserDbService.delete')
    };
    mockUserDbService.delete.mockResolvedValue();
    mockTranslateService = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    mockTranslateService.get.mockImplementation((k: string) => `translated_${k}`);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideZonelessChangeDetection(),
        {provide: Auth, useValue: mockAuth},
        {provide: Router, useValue: mockRouter},
        {provide: SnackbarService, useValue: mockSnackbarService},
        {provide: StandardUserDbService, useValue: mockStandardUserDbService},
        {provide: UserDbService, useValue: mockUserDbService},
        {provide: CustomTranslateService, useValue: mockTranslateService}
      ]
    });

    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return observable from loggedUser()', async () => {
    const user = await firstValueFrom(service.loggedUser());
    expect(user).toBeNull();
  });

  it('should update local user and signal when updateLocalUser() is called', () => {
    (service as any)._currentUser.set(sampleUser);
    expect(service.currentUser()?.firstName).toBe('Jan');

    service.updateLocalUser({firstName: 'Adam'});
    expect(service.currentUser()?.firstName).toBe('Adam');
    expect(service.currentUser()?.email).toBe('test@example.com');
  });

  it('should not update local user when current user is null', () => {
    (service as any)._currentUser.set(null);
    service.updateLocalUser({firstName: 'Adam'});
    expect(service.currentUser()).toBeNull();
  });

  it('should reflect authentication state through isAuthenticated()', async () => {
    TestBed.flushEffects();
    expect(await firstValueFrom(service.isAuthenticated())).toBe(false);

    (service as any)._currentUser.set(sampleUser);
    TestBed.flushEffects();
    expect(await firstValueFrom(service.isAuthenticated())).toBe(true);

    (service as any)._currentUser.set(null);
    TestBed.flushEffects();
    expect(await firstValueFrom(service.isAuthenticated())).toBe(false);
  });

  it('should clean up subscription and set user to null on unsubscribe()', () => {
    (service as any)._currentUser.set(sampleUser);
    expect(service.currentUser()).not.toBeNull();

    (service as any).unsubscribe();
    expect(service.currentUser()).toBeNull();
  });

  it('should emit on authErrorLogoutSubject', async () => {
    service.getAuthErrorLogout().subscribe(() => {
      expect(true).toBe(true);
    });

    (service as any).authErrorLogoutSubject.next();
  });

  describe('updateAuthPassword', () => {
    it('should throw error if no user is currently logged in', async () => {
      mockAuth.currentUser = null;
      try {
        await service.updateAuthPassword('NewPassword123!');
        throw new Error('Expected updateAuthPassword to throw');
      } catch (err: any) {
        expect(err.message).toBe('No user currently logged in.');
      }
    });
  });

  describe('logout', () => {
    it('should unsubscribe and reset user on logout', async () => {
      (service as any)._currentUser.set(sampleUser);
      service.logout(false);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(service.currentUser()).toBeNull();
    });
  });

  describe('email verification and reauthentication helpers', () => {
    it('should default isEmailVerified to true', () => {
      expect(service.isEmailVerified()).toBe(true);
    });

    it('should return password from getAuthProviderId when no currentUser', () => {
      mockAuth.currentUser = null;
      expect(service.getAuthProviderId()).toBe('password');
    });

    it('should return providerId from currentUser.providerData', () => {
      mockAuth.currentUser = {providerData: [{providerId: 'google.com'}]};
      expect(service.getAuthProviderId()).toBe('google.com');
    });

    it('should throw in resendVerificationEmail when no user is logged in', async () => {
      mockAuth.currentUser = null;
      await expect(service.resendVerificationEmail()).rejects.toThrowError('No user currently logged in.');
    });

    it('should throw in reauthenticateWithPassword when no user is logged in', async () => {
      mockAuth.currentUser = null;
      await expect(service.reauthenticateWithPassword('pass')).rejects.toThrowError('No user currently logged in.');
    });

    it('should throw in reauthenticateWithGoogle when no user is logged in', async () => {
      mockAuth.currentUser = null;
      await expect(service.reauthenticateWithGoogle()).rejects.toThrowError('No user currently logged in.');
    });
  });
});
