import {FirebaseError} from '@angular/fire/app';
import {getFirebaseAuthErrorCode, getFirebaseAuthErrorKey, isPopupClosedError} from './firebase-error.util';

describe('firebase-error.util', () => {
  describe('getFirebaseAuthErrorCode', () => {
    it('should extract code from a FirebaseError instance', () => {
      const err = new FirebaseError('auth/invalid-credential', 'Invalid credential');
      expect(getFirebaseAuthErrorCode(err)).toBe('auth/invalid-credential');
    });

    it('should extract code from a plain object with a string code property', () => {
      expect(getFirebaseAuthErrorCode({code: 'auth/wrong-password'})).toBe('auth/wrong-password');
    });

    it('should return null for non-objects, null, undefined, or objects without string code', () => {
      expect(getFirebaseAuthErrorCode(null)).toBeNull();
      expect(getFirebaseAuthErrorCode(undefined)).toBeNull();
      expect(getFirebaseAuthErrorCode('auth/invalid-email')).toBeNull();
      expect(getFirebaseAuthErrorCode(new Error('boom'))).toBeNull();
      expect(getFirebaseAuthErrorCode({code: 123})).toBeNull();
    });
  });

  describe('getFirebaseAuthErrorKey', () => {
    it('should map known Firebase auth error codes to translation keys', () => {
      expect(getFirebaseAuthErrorKey({code: 'auth/invalid-credential'})).toBe('auth.errors.invalidCredential');
      expect(getFirebaseAuthErrorKey({code: 'auth/user-not-found'})).toBe('auth.errors.invalidCredential');
      expect(getFirebaseAuthErrorKey({code: 'auth/wrong-password'})).toBe('auth.errors.invalidCredential');
      expect(getFirebaseAuthErrorKey({code: 'auth/invalid-email'})).toBe('auth.errors.invalidEmail');
      expect(getFirebaseAuthErrorKey({code: 'auth/email-already-in-use'})).toBe('auth.errors.emailAlreadyInUse');
      expect(getFirebaseAuthErrorKey({code: 'auth/weak-password'})).toBe('auth.errors.weakPassword');
      expect(getFirebaseAuthErrorKey({code: 'auth/too-many-requests'})).toBe('auth.errors.tooManyRequests');
      expect(getFirebaseAuthErrorKey({code: 'auth/requires-recent-login'})).toBe('auth.errors.requiresRecentLogin');
      expect(getFirebaseAuthErrorKey({code: 'auth/popup-closed-by-user'})).toBe('auth.errors.popupClosed');
      expect(getFirebaseAuthErrorKey({code: 'auth/cancelled-popup-request'})).toBe('auth.errors.popupClosed');
      expect(getFirebaseAuthErrorKey({code: 'auth/popup-blocked'})).toBe('auth.errors.popupBlocked');
      expect(getFirebaseAuthErrorKey({code: 'auth/network-request-failed'})).toBe('auth.errors.networkError');
      expect(getFirebaseAuthErrorKey({code: 'auth/user-disabled'})).toBe('auth.errors.userDisabled');
      expect(getFirebaseAuthErrorKey({code: 'auth/operation-not-allowed'})).toBe('auth.errors.operationNotAllowed');
      expect(getFirebaseAuthErrorKey({code: 'auth/provider-already-linked'})).toBe('auth.errors.providerAlreadyLinked');
      expect(getFirebaseAuthErrorKey({code: 'auth/credential-already-in-use'})).toBe(
        'auth.errors.credentialAlreadyInUse'
      );
      expect(getFirebaseAuthErrorKey({code: 'auth/no-such-provider'})).toBe('auth.errors.noSuchProvider');
    });

    it('should return default fallback key for unknown or missing error codes', () => {
      expect(getFirebaseAuthErrorKey({code: 'auth/unknown-code'})).toBe('auth.errors.generic');
      expect(getFirebaseAuthErrorKey(new Error('unexpected'))).toBe('auth.errors.generic');
    });

    it('should return custom fallback key when provided', () => {
      expect(getFirebaseAuthErrorKey({code: 'auth/unknown-code'}, 'custom.fallback')).toBe('custom.fallback');
    });
  });

  describe('isPopupClosedError', () => {
    it('should return true for popup-closed-by-user and cancelled-popup-request', () => {
      expect(isPopupClosedError({code: 'auth/popup-closed-by-user'})).toBe(true);
      expect(isPopupClosedError({code: 'auth/cancelled-popup-request'})).toBe(true);
      expect(isPopupClosedError(new FirebaseError('auth/popup-closed-by-user', 'closed'))).toBe(true);
    });

    it('should return false for other errors', () => {
      expect(isPopupClosedError({code: 'auth/popup-blocked'})).toBe(false);
      expect(isPopupClosedError({code: 'auth/invalid-credential'})).toBe(false);
      expect(isPopupClosedError(null)).toBe(false);
    });
  });
});
