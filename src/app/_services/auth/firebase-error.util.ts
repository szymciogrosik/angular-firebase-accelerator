import {FirebaseError} from '@angular/fire/app';

const FIREBASE_AUTH_ERROR_MAP: Record<string, string> = {
  'auth/invalid-credential': 'auth.errors.invalidCredential',
  'auth/user-not-found': 'auth.errors.invalidCredential',
  'auth/wrong-password': 'auth.errors.invalidCredential',
  'auth/invalid-email': 'auth.errors.invalidEmail',
  'auth/email-already-in-use': 'auth.errors.emailAlreadyInUse',
  'auth/weak-password': 'auth.errors.weakPassword',
  'auth/too-many-requests': 'auth.errors.tooManyRequests',
  'auth/requires-recent-login': 'auth.errors.requiresRecentLogin',
  'auth/popup-closed-by-user': 'auth.errors.popupClosed',
  'auth/cancelled-popup-request': 'auth.errors.popupClosed',
  'auth/popup-blocked': 'auth.errors.popupBlocked',
  'auth/network-request-failed': 'auth.errors.networkError',
  'auth/user-disabled': 'auth.errors.userDisabled',
  'auth/operation-not-allowed': 'auth.errors.operationNotAllowed',
  'auth/provider-already-linked': 'auth.errors.providerAlreadyLinked',
  'auth/credential-already-in-use': 'auth.errors.credentialAlreadyInUse',
  'auth/no-such-provider': 'auth.errors.noSuchProvider'
};

export function getFirebaseAuthErrorCode(error: unknown): string | null {
  if (error instanceof FirebaseError) {
    return error.code;
  }
  if (error && typeof error === 'object' && 'code' in error && typeof (error as {code?: unknown}).code === 'string') {
    return (error as {code: string}).code;
  }
  return null;
}

export function getFirebaseAuthErrorKey(error: unknown, fallbackKey = 'auth.errors.generic'): string {
  const code = getFirebaseAuthErrorCode(error);
  if (code && code in FIREBASE_AUTH_ERROR_MAP) {
    return FIREBASE_AUTH_ERROR_MAP[code];
  }
  return fallbackKey;
}

export function isPopupClosedError(error: unknown): boolean {
  const code = getFirebaseAuthErrorCode(error);
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';
}
