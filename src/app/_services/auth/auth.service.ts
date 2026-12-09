import {computed, inject, Injectable, Injector, runInInjectionContext, signal} from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  User,
  deleteUser
} from '@angular/fire/auth';
import {BehaviorSubject, map, Observable, Subject, Subscription} from 'rxjs';
import {toSignal} from '@angular/core/rxjs-interop';
import {FirebaseError} from '@angular/fire/app';
import {Router} from '@angular/router';
import {SnackbarService} from '../util/snackbar.service';
import {StandardUserDbService} from '../../_database/auth/standard-user-db.service';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {CustomUser} from '../../_models/user/custom-user';
import {RedirectionEnum} from '../../../utils/redirection.enum';
import {AccessRole} from '../../_models/user/access-role';

export type DeleteAccountResult = 'deleted' | 'requires-recent-login' | 'error';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly snackbarService = inject(SnackbarService);
  private readonly standardUserService = inject(StandardUserDbService);
  private readonly userDbService = inject(UserDbService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly injector = inject(Injector);

  private readonly userSubject = new BehaviorSubject<CustomUser | null>(null);
  private readonly user$ = this.userSubject.asObservable();
  private readonly authErrorLogoutSubject = new Subject<void>();
  private userSubscription: Subscription | null = null;

  private pendingRegistrationInfo: { firstName: string, lastName: string, roles: AccessRole[] } | null = null;
  private googleSsoInProgress = false;

  public readonly currentUser = toSignal(this.user$, {initialValue: null});
  public readonly isLoggedIn = computed(() => !!this.currentUser());
  private readonly _isLoading = signal(true);
  public readonly isLoading = this._isLoading.asReadonly();
  public readonly isEmailVerified = signal<boolean>(true);

  constructor() {
    this.listenForAuthChanges();
  }

  private listenForAuthChanges() {
    onAuthStateChanged(this.auth, (firebaseUser: User | null) => {
      if (this.googleSsoInProgress) {
        return;
      }
      this.handleAuthStateChange(firebaseUser);
    });
  }

  private handleAuthStateChange(firebaseUser: User | null): void {
    this._isLoading.set(true);
    this.isEmailVerified.set(firebaseUser ? firebaseUser.emailVerified : true);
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
    this.userSubscription = this.standardUserService.watchUser(firebaseUser.uid, firebaseUser.email)
      .subscribe({
        next: async (foundUser) => {
          try {
            if (foundUser) {
              if (foundUser.isDeleted) {
                this.logout(false);
                this.authErrorLogoutSubject.next();
                this.snackbarService.openLongSnackBar(this.translateService.get('login.error.invalidUser'));
              } else {
                this.userSubject.next(foundUser);
              }
            } else {
              // Check if this is a pending registration
              if (this.pendingRegistrationInfo) {
                const registrationInfo = this.pendingRegistrationInfo;
                this.pendingRegistrationInfo = null;
                const newUser: CustomUser = {
                  id: '',
                  uid: firebaseUser.uid,
                  email: firebaseUser.email || '',
                  firstName: registrationInfo.firstName,
                  lastName: registrationInfo.lastName,
                  roles: registrationInfo.roles,
                  isDeleted: false
                };

                await this.standardUserService.create(newUser);
                // The watchUser subscription will trigger again when the user is created
              } else {
                this.logout(false);
                this.authErrorLogoutSubject.next();
                this.snackbarService.openLongSnackBar(this.translateService.get('login.error.invalidUser'));
              }
            }
          } catch (err) {
            console.error(err);
            this.pendingRegistrationInfo = null;
            this.logout(false);
            this.authErrorLogoutSubject.next();
            this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
          } finally {
            this._isLoading.set(false);
          }
        },
        error: (err) => {
          console.error(err);
          this.pendingRegistrationInfo = null;
          this.logout(false);
          this.authErrorLogoutSubject.next();
          this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
          this._isLoading.set(false);
        }
      });
  }

  public async registerUser(email: string, password: string): Promise<string> {
    const cleanEmail = email?.trim() || '';
    const { initializeApp, getApps } = await import('firebase/app');
    const {
      getAuth,
      connectAuthEmulator,
      createUserWithEmailAndPassword: createSecondaryUser,
      signOut: signSecondaryOut
    } = await import('firebase/auth');

    const secondaryAppName = 'SecondaryAuthApp';
    const existingApp = getApps().find(app => app.name === secondaryAppName);
    const secondaryApp = existingApp || initializeApp(this.auth.app.options, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    if (!existingApp && (this.auth as unknown as {emulatorConfig?: unknown}).emulatorConfig) {
      connectAuthEmulator(secondaryAuth, 'http://127.0.0.1:9099', {disableWarnings: true});
    }

    try {
      const userCredential = await createSecondaryUser(secondaryAuth, cleanEmail, password);
      if (!userCredential.user?.uid) throw new Error('UID undefined');
      return userCredential.user.uid;
    } finally {
      await signSecondaryOut(secondaryAuth);
    }
  }

  public async registerUserWithDetails(email: string, password: string, firstName: string, lastName: string): Promise<void> {
    this.pendingRegistrationInfo = {
      firstName: firstName,
      lastName: lastName,
      roles: []
    };
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      try {
        await sendEmailVerification(userCredential.user);
      } catch (err) {
        console.error('Failed to send verification email', err);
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

  public getAuthProviderId(): string {
    return this.auth.currentUser?.providerData?.[0]?.providerId || 'password';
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
      console.error(err);
      const code = err instanceof FirebaseError ? err.code : (err as {code?: string})?.code;
      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        throw this.translateService.get('login.error.invalidCredentials');
      }
      throw this.translateService.get('login.error.internal');
    }
  }

  public async loginWithGoogleSso(isRegistration: boolean = false): Promise<void> {
    this.googleSsoInProgress = true;
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(this.auth, provider);

      const additionalInfo = getAdditionalUserInfo(userCredential);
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
        await signOut(this.auth);
        throw this.translateService.get('login.error.invalidUser');
      }
      this.googleSsoInProgress = false;
      this.handleAuthStateChange(userCredential.user);
    } catch (err: unknown) {
      this.googleSsoInProgress = false;
      this.pendingRegistrationInfo = null;
      const code = err instanceof FirebaseError ? err.code : (err as {code?: string})?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw err;
      }
      console.error(err);
      if (err === this.translateService.get('login.error.invalidUser')) {
        throw err;
      }
      throw this.translateService.get('login.error.internal');
    }
  }

  public async updateAuthPassword(newPassword: string): Promise<void> {
    if (!this.auth.currentUser) {
      throw new Error('No user currently logged in.');
    }

    try {
      await updatePassword(this.auth.currentUser, newPassword);
    } catch (error) {
      console.error('Failed to update password', error);
      throw error;
    }
  }

  public async sendPasswordResetLink(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (error) {
      console.error('Failed to send password reset email', error);
      throw error;
    }
  }

  public logout(withRedirection: boolean): void {
    if (this.injector) {
      runInInjectionContext(this.injector, () => {
        signOut(this.auth).then(() => {
          this.unsubscribe();
          if (withRedirection) this.router.navigate([RedirectionEnum.LOGIN]);
        }).catch(err => {
          console.error(err);
          this.userSubject.next(null);
          this.snackbarService.openLongSnackBar(this.translateService.get('login.error.internal'));
        });
      });
    } else {
      signOut(this.auth).then(() => {
        this.unsubscribe();
        if (withRedirection) this.router.navigate([RedirectionEnum.LOGIN]);
      });
    }
  }

  private unsubscribe(): void {
    this.userSubscription?.unsubscribe();
    this.userSubscription = null;
    this.userSubject.next(null);
  }

  public isAuthenticated(): Observable<boolean> {
    return this.user$.pipe(map(u => !!u));
  }

  public loggedUser(): Observable<CustomUser | null> {
    return this.user$;
  }

  public updateLocalUser(data: Partial<CustomUser>): void {
    const current = this.userSubject.value;
    if (current) {
      this.userSubject.next({ ...current, ...data });
    }
  }

  public getAuthErrorLogout(): Observable<void> {
    return this.authErrorLogoutSubject.asObservable();
  }

  public async deleteCurrentUserAccount(): Promise<DeleteAccountResult> {
    const firebaseUser = this.auth.currentUser;
    const currentUser = this.userSubject.value;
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

    let cleanedUp = false;
    try {
      await this.cleanupUserData(currentUser);
      cleanedUp = true;
      await deleteUser(firebaseUser);
      this.userSubject.next(null);
      await this.router.navigate([RedirectionEnum.HOME]);
      return 'deleted';
    } catch (error) {
      console.error('Failed to delete user account', error);
      if (cleanedUp) {
        try {
          await this.userDbService.create(currentUser);
        } catch (restoreError) {
          console.error('Failed to restore user data after failed account deletion', restoreError);
        }
      }
      if (this.auth.currentUser) {
        this.watchCurrentUser(this.auth.currentUser);
      }
      if (error instanceof FirebaseError && error.code === 'auth/requires-recent-login') {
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
      await this.userDbService.delete(user.id);
    }
  }
}
