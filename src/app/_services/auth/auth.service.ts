import {computed, inject, Injectable, Injector, runInInjectionContext, signal} from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  unlink,
  updatePassword,
  User,
  verifyBeforeUpdateEmail
} from '@angular/fire/auth';
import {map, Observable, Subject, Subscription} from 'rxjs';
import {toObservable} from '@angular/core/rxjs-interop';
import {Router} from '@angular/router';
import {SnackbarService} from '../util/snackbar.service';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {LoggerService} from '../logger/logger.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {CustomUser} from '../../_models/user/custom-user';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {AccessRole} from '../../_models/user/access-role';
import {getFirebaseAuthErrorCode, isPopupClosedError} from './firebase-error.util';
import {AnnouncementDataService} from '../announcement/announcement-data.service';

export type DeleteAccountResult = 'deleted' | 'requires-recent-login' | 'error';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly snackbarService = inject(SnackbarService);
  private readonly userDbService = inject(UserDbService);
  private readonly announcementDataService = inject(AnnouncementDataService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly logger = inject(LoggerService);
  private readonly injector = inject(Injector);

  private readonly _currentUser = signal<CustomUser | null>(null);
  private readonly user$ = toObservable(this._currentUser);
  private readonly authErrorLogoutSubject = new Subject<void>();
  private userSubscription: Subscription | null = null;

  private pendingRegistrationInfo: {firstName: string; lastName: string; roles: AccessRole[]} | null = null;
  private isCreatingPendingUser = false;
  private googleSsoInProgress = false;

  public readonly currentUser = this._currentUser.asReadonly();
  public readonly isLoggedIn = computed(() => !!this._currentUser());
  private readonly _isLoading = signal(true);
  public readonly isLoading = this._isLoading.asReadonly();
  public readonly isEmailVerified = signal<boolean>(true);
  private readonly _linkedProviders = signal<string[]>([]);
  public readonly linkedProviders = this._linkedProviders.asReadonly();

  constructor() {
    this.listenForAuthChanges();
  }

  private listenForAuthChanges(): void {
    onAuthStateChanged(this.auth, (firebaseUser: User | null) => {
      if (this.googleSsoInProgress) {
        return;
      }
      this.handleAuthStateChange(firebaseUser);
    });
  }

  private updateLinkedProviders(firebaseUser: User | null): void {
    const providers = firebaseUser?.providerData?.map(p => p.providerId).filter(Boolean) ?? [];
    this._linkedProviders.set(providers);
  }

  private handleAuthStateChange(firebaseUser: User | null): void {
    this._isLoading.set(true);
    this.isEmailVerified.set(firebaseUser ? firebaseUser.emailVerified : true);
    this.updateLinkedProviders(firebaseUser);
    this.userSubscription?.unsubscribe();

    if (firebaseUser) {
      this.watchCurrentUser(firebaseUser);
    } else {
      this.unsubscribe();
      this._isLoading.set(false);
    }
  }

  private watchCurrentUser(firebaseUser: User): void {
    this.userSubscription?.unsubscribe();
    this.userSubscription = this.userDbService.getUser(firebaseUser.uid).subscribe({
      next: async foundUser => {
        let keepLoading = false;
        try {
          if (foundUser) {
            if (foundUser.isDeleted) {
              this.logout(false);
              this.authErrorLogoutSubject.next();
              this.snackbarService.openLongSnackBar(this.translateService.get('login.error.invalidUser'));
            } else {
              this._currentUser.set(foundUser);
            }
          } else if (this.pendingRegistrationInfo) {
            const registrationInfo = this.pendingRegistrationInfo;
            this.pendingRegistrationInfo = null;
            this.isCreatingPendingUser = true;
            const newUser: CustomUser = {
              id: '',
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              firstName: registrationInfo.firstName,
              lastName: registrationInfo.lastName,
              roles: registrationInfo.roles,
              isDeleted: false
            };

            try {
              await this.userDbService.create(newUser);
              keepLoading = true;
            } catch (createErr) {
              try {
                await deleteUser(firebaseUser);
              } catch (cleanupErr) {
                this.logger.error('Failed to clean up orphaned Firebase Auth user', cleanupErr);
              }
              throw createErr;
            } finally {
              this.isCreatingPendingUser = false;
            }
            // The watchUser subscription will trigger again when the user is created
          } else if (this.isCreatingPendingUser) {
            // Creation is still in flight; ignore intermediate null snapshots
            keepLoading = true;
            return;
          } else {
            this.logout(false);
            this.authErrorLogoutSubject.next();
            this.snackbarService.openLongSnackBar(this.translateService.get('login.error.invalidUser'));
          }
        } catch (err) {
          this.logger.error('Failed to process user snapshot', err);
          this.pendingRegistrationInfo = null;
          this.logout(false);
          this.authErrorLogoutSubject.next();
          this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
        } finally {
          if (!keepLoading) {
            this._isLoading.set(false);
          }
        }
      },
      error: err => {
        this.logger.error('User snapshot stream error', err);
        this.pendingRegistrationInfo = null;
        this.logout(false);
        this.authErrorLogoutSubject.next();
        this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
        this._isLoading.set(false);
      }
    });
  }

  public async registerUser(email: string, password: string): Promise<string> {
    return this.registerUserWithRollback(email, password);
  }

  public async registerUserWithRollback(
    email: string,
    password: string,
    onCreated?: (uid: string) => Promise<void>
  ): Promise<string> {
    const cleanEmail = email?.trim() || '';
    const {initializeApp, getApps, deleteApp} = await import('firebase/app');
    const {
      getAuth,
      connectAuthEmulator,
      createUserWithEmailAndPassword: createSecondaryUser,
      deleteUser: deleteSecondaryUser,
      signOut: signSecondaryOut
    } = await import('firebase/auth');

    const secondaryAppName = 'SecondaryAuthApp';
    const existingApp = getApps().find(app => app.name === secondaryAppName);
    const secondaryApp = existingApp || initializeApp(this.auth.app.options, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    if (!existingApp && (this.auth as unknown as {emulatorConfig?: unknown}).emulatorConfig) {
      connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', {disableWarnings: true});
    }

    let createdUser: User | null = null;
    try {
      const userCredential = await createSecondaryUser(secondaryAuth, cleanEmail, password);
      createdUser = userCredential.user;
      if (!createdUser?.uid) {
        throw new Error('UID undefined');
      }
      if (onCreated) {
        await onCreated(createdUser.uid);
      }
      return createdUser.uid;
    } catch (err) {
      if (createdUser) {
        try {
          await deleteSecondaryUser(createdUser);
        } catch (cleanupErr) {
          this.logger.error('Failed to clean up secondary Auth user after creation error', cleanupErr);
        }
      }
      throw err;
    } finally {
      try {
        await signSecondaryOut(secondaryAuth);
      } catch (signOutErr) {
        this.logger.error('Failed to sign out secondary Auth instance', signOutErr);
      }
      try {
        await deleteApp(secondaryApp);
      } catch (deleteAppErr) {
        this.logger.error('Failed to delete secondary Firebase App instance', deleteAppErr);
      }
    }
  }

  public async registerUserWithDetails(
    email: string,
    password: string,
    firstName: string,
    lastName: string
  ): Promise<void> {
    this.pendingRegistrationInfo = {
      firstName,
      lastName,
      roles: []
    };
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      try {
        await sendEmailVerification(userCredential.user);
      } catch (err) {
        this.logger.error('Failed to send verification email', err);
      }
    } catch (err) {
      this.pendingRegistrationInfo = null;
      throw err;
    }
  }

  public async resendVerificationEmail(): Promise<void> {
    if (!this.auth.currentUser) {
      throw new Error('No user currently logged in.');
    }
    await sendEmailVerification(this.auth.currentUser);
  }

  public async refreshEmailVerification(): Promise<boolean> {
    const firebaseUser = this.auth.currentUser;
    if (!firebaseUser) {
      return false;
    }
    await reload(firebaseUser);
    const verified = firebaseUser.emailVerified;
    this.isEmailVerified.set(verified);
    return verified;
  }

  public getAuthProviderId(): string {
    return this.auth.currentUser?.providerData?.[0]?.providerId || 'password';
  }

  public async requestEmailChange(newEmail: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('No user currently logged in.');
    }
    await verifyBeforeUpdateEmail(user, newEmail.trim());
  }

  public async linkGoogleProvider(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('No user currently logged in.');
    }
    await linkWithPopup(user, new GoogleAuthProvider());
    this.updateLinkedProviders(user);
  }

  public async unlinkProvider(providerId: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('No user currently logged in.');
    }
    if ((user.providerData?.length ?? 0) <= 1) {
      throw new Error(this.translateService.get('profile.providers.cannotUnlinkLast'));
    }
    await unlink(user, providerId);
    this.updateLinkedProviders(user);
  }

  public async reauthenticateWithPassword(password: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user || !user.email) {
      throw new Error('No user currently logged in.');
    }
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
  }

  public async reauthenticateWithGoogle(): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('No user currently logged in.');
    }
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
  }

  public async loginWithEmailAndPassword(email: string, password: string): Promise<void> {
    try {
      await signInWithEmailAndPassword(this.auth, email, password);
    } catch (err: unknown) {
      this.logger.error('Email/password login failed', err);
      throw err instanceof Error ? err : new Error(this.translateService.get('login.error.internal'));
    }
  }

  public async loginWithGoogleSso(isRegistration: boolean = false): Promise<void> {
    this.googleSsoInProgress = true;
    let newlyCreatedUser: User | null = null;
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(this.auth, provider);

      const additionalInfo = getAdditionalUserInfo(userCredential);
      if (additionalInfo?.isNewUser) {
        newlyCreatedUser = userCredential.user;
      }

      if (isRegistration && additionalInfo?.isNewUser) {
        const profile = additionalInfo.profile as {given_name?: string; name?: string; family_name?: string} | null;
        const firstName = profile?.given_name || profile?.name || '';
        const lastName = profile?.family_name || '';
        this.pendingRegistrationInfo = {
          firstName,
          lastName,
          roles: []
        };
      } else if (isRegistration && !additionalInfo?.isNewUser) {
        this.pendingRegistrationInfo = null;
      } else if (!isRegistration && additionalInfo?.isNewUser) {
        this.pendingRegistrationInfo = null;
        await deleteUser(userCredential.user);
        newlyCreatedUser = null;
        await signOut(this.auth);
        throw new Error(this.translateService.get('login.error.invalidUser'));
      }
      this.googleSsoInProgress = false;
      this.handleAuthStateChange(userCredential.user);
    } catch (err: unknown) {
      this.googleSsoInProgress = false;
      this.pendingRegistrationInfo = null;
      if (newlyCreatedUser) {
        try {
          await deleteUser(newlyCreatedUser);
          await signOut(this.auth);
        } catch (cleanupErr) {
          this.logger.error('Failed to clean up orphaned Google SSO user', cleanupErr);
        }
      }
      if (isPopupClosedError(err)) {
        throw err;
      }
      this.logger.error('Google SSO login failed', err);
      throw err instanceof Error ? err : new Error(this.translateService.get('login.error.internal'));
    }
  }

  public async updateAuthPassword(newPassword: string): Promise<void> {
    if (!this.auth.currentUser) {
      throw new Error('No user currently logged in.');
    }

    try {
      await updatePassword(this.auth.currentUser, newPassword);
    } catch (error) {
      this.logger.error('Failed to update password', error);
      throw error;
    }
  }

  public async sendPasswordResetLink(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      this.logger.error('Failed to send password reset email', error);
      throw error;
    }
  }

  public logout(withRedirection: boolean): void {
    const performSignOut = () => {
      signOut(this.auth)
        .then(() => {
          this.unsubscribe();
          if (withRedirection) this.router.navigate([RedirectionEnum.LOGIN]);
        })
        .catch(err => {
          this.logger.error('Sign out failed', err);
          this._currentUser.set(null);
          this._linkedProviders.set([]);
          this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
        });
    };

    if (this.injector) {
      runInInjectionContext(this.injector, performSignOut);
    } else {
      performSignOut();
    }
  }

  private unsubscribe(): void {
    this.userSubscription?.unsubscribe();
    this.userSubscription = null;
    this._currentUser.set(null);
    this._linkedProviders.set([]);
  }

  public isAuthenticated(): Observable<boolean> {
    return this.user$.pipe(map(u => !!u));
  }

  public loggedUser(): Observable<CustomUser | null> {
    return this.user$;
  }

  public updateLocalUser(data: Partial<CustomUser>): void {
    const current = this._currentUser();
    if (current) {
      this._currentUser.set({...current, ...data});
    }
  }

  public getAuthErrorLogout(): Observable<void> {
    return this.authErrorLogoutSubject.asObservable();
  }

  public async deleteCurrentUserAccount(): Promise<DeleteAccountResult> {
    const firebaseUser = this.auth.currentUser;
    const currentUser = this._currentUser();
    if (!firebaseUser || !currentUser) {
      return 'error';
    }

    const lastSignInTime = firebaseUser.metadata?.lastSignInTime;
    if (lastSignInTime) {
      const lastSignInMs = Date.parse(lastSignInTime);
      const recentLoginWindowMs = 5 * 60 * 1000;
      if (!Number.isNaN(lastSignInMs) && Date.now() - lastSignInMs > recentLoginWindowMs) {
        return 'requires-recent-login';
      }
    }

    this.userSubscription?.unsubscribe();
    this.userSubscription = null;

    let dataDeleted = false;
    try {
      await this.cleanupUserData(currentUser);
      dataDeleted = true;
      await deleteUser(firebaseUser);
      this._currentUser.set(null);
      this._linkedProviders.set([]);
      await this.router.navigate([RedirectionEnum.HOME]);
      return 'deleted';
    } catch (error) {
      this.logger.error('Failed to delete user account', error);
      if (dataDeleted && this.auth.currentUser) {
        try {
          await this.userDbService.create(currentUser);
        } catch (restoreErr) {
          this.logger.error('Failed to restore user data after account deletion failure', restoreErr);
        }
      }
      const code = getFirebaseAuthErrorCode(error);
      if (this.auth.currentUser) {
        this.watchCurrentUser(this.auth.currentUser);
      }
      if (code === 'auth/requires-recent-login') {
        return 'requires-recent-login';
      }
      return 'error';
    }
  }

  /**
   * Deletes all Firestore documents belonging to the user before removing their Firebase Auth account.
   * When adding new per-user collections, always add their cleanup here.
   */
  private async cleanupUserData(user: CustomUser): Promise<void> {
    if (user.id) {
      await this.announcementDataService.deleteAllUserReads(user.id);
      await this.userDbService.delete(user.id);
    }
  }
}
