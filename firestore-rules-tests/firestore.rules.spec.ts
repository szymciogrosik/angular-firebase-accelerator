import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'demo-angular-firebase-accelerator';
const RULES_PATH = resolve(process.cwd(), 'firestore.rules');

describe('Firestore Security Rules', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync(RULES_PATH, 'utf8'),
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  async function seedDoc(path: string, data: Record<string, unknown>): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, path), data);
    });
  }

  describe('Unauthenticated access', () => {
    it('allows reading public_settings/general', async () => {
      await seedDoc('public_settings/general', { allowForRegistering: true });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertSucceeds(getDoc(doc(unauthDb, 'public_settings/general')));
    });

    it('denies writing public_settings/general', async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(
        setDoc(doc(unauthDb, 'public_settings/general'), { allowForRegistering: false }),
      );
    });

    it('denies reading or writing unknown collections', async () => {
      await seedDoc('secrets/doc1', { value: 'top-secret' });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(unauthDb, 'secrets/doc1')));
      await assertFails(setDoc(doc(unauthDb, 'secrets/doc1'), { value: 'hacked' }));
    });

    it('denies reading and writing users/u1', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false,
      });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(unauthDb, 'users/u1')));
      await assertFails(
        setDoc(doc(unauthDb, 'users/u1'), {
          firstName: 'Hacker',
          roles: [],
          isDeleted: false,
        }),
      );
    });
  });

  describe('Authenticated regular user (u1)', () => {
    it('allows reading own users/u1 document', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertSucceeds(getDoc(doc(u1Db, 'users/u1')));
    });

    it('denies reading another user users/u2 document', async () => {
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(getDoc(doc(u1Db, 'users/u2')));
    });

    it('allows creating own users/u1 with empty roles', async () => {
      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertSucceeds(
        setDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alice',
          roles: [],
          isDeleted: false,
        }),
      );
    });

    it('denies creating own users/u1 with elevated roles', async () => {
      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        setDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alice',
          roles: ['ADMIN_CORE_SETTINGS'],
          isDeleted: false,
        }),
      );
    });

    it('allows updating own firstName without changing roles or isDeleted', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertSucceeds(
        updateDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alicia',
        }),
      );
    });

    it('denies updating own roles', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        updateDoc(doc(u1Db, 'users/u1'), {
          roles: ['ADMIN_CORE_SETTINGS'],
        }),
      );
    });

    it('denies creating own users/u1 when allowForRegistering is false', async () => {
      await seedDoc('public_settings/general', { allowForRegistering: false });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        setDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alice',
          roles: [],
          isDeleted: false,
        }),
      );
    });

    it('denies updating disallowed fields like email or unsafe photoUrl', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        email: 'alice@example.com',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), { email: 'hacker@example.com' }));
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), { photoUrl: 'javascript:alert(1)' }));
    });

    it('denies soft-deleted user from updating or deleting own document', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: true,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), { firstName: 'Alicia' }));
      await assertFails(deleteDoc(doc(u1Db, 'users/u1')));
    });

    it('denies updating own isDeleted flag', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false,
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        updateDoc(doc(u1Db, 'users/u1'), {
          isDeleted: true,
        }),
      );
    });
  });

  describe('Admin user (admin1 with ADMIN_CORE_SETTINGS)', () => {
    beforeEach(async () => {
      await seedDoc('users/admin1', {
        firstName: 'Admin',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: false,
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false,
      });
    });

    it('allows reading, updating, and deleting other users', async () => {
      const adminDb = testEnv.authenticatedContext('admin1').firestore();
      const targetUser = doc(adminDb, 'users/u2');

      await assertSucceeds(getDoc(targetUser));
      await assertSucceeds(
        updateDoc(targetUser, {
          roles: ['ADMIN_PAGE_ACCESS'],
          isDeleted: true,
        }),
      );
      await assertSucceeds(deleteDoc(targetUser));
    });

    it('allows writing public_settings/general', async () => {
      const adminDb = testEnv.authenticatedContext('admin1').firestore();
      await assertSucceeds(
        setDoc(doc(adminDb, 'public_settings/general'), {
          allowForRegistering: false,
        }),
      );
    });
  });

  describe('Read-only admin & soft-deleted admin', () => {
    it('allows ADMIN_PAGE_ACCESS to read users but denies writing settings or mutating users', async () => {
      await seedDoc('users/viewerAdmin', {
        firstName: 'Viewer',
        roles: ['ADMIN_PAGE_ACCESS'],
        isDeleted: false,
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false,
      });

      const viewerDb = testEnv.authenticatedContext('viewerAdmin').firestore();
      await assertSucceeds(getDoc(doc(viewerDb, 'users/u2')));
      await assertFails(setDoc(doc(viewerDb, 'public_settings/general'), { allowForRegistering: false }));
      await assertFails(updateDoc(doc(viewerDb, 'users/u2'), { firstName: 'Hacked' }));
      await assertFails(deleteDoc(doc(viewerDb, 'users/u2')));
    });

    it('denies soft-deleted admin from admin operations', async () => {
      await seedDoc('users/deletedAdmin', {
        firstName: 'DeletedAdmin',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: true,
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false,
      });

      const deletedAdminDb = testEnv.authenticatedContext('deletedAdmin').firestore();
      await assertFails(getDoc(doc(deletedAdminDb, 'users/u2')));
      await assertFails(setDoc(doc(deletedAdminDb, 'public_settings/general'), { allowForRegistering: false }));
    });
  });
});
