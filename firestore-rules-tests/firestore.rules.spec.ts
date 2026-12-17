import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment
} from '@firebase/rules-unit-testing';
import {deleteDoc, doc, getDoc, setDoc, updateDoc} from 'firebase/firestore';
import {afterAll, beforeAll, beforeEach, describe, it} from 'vitest';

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
        port: 8080
      }
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  async function seedDoc(path: string, data: Record<string, unknown>): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async context => {
      const db = context.firestore();
      await setDoc(doc(db, path), data);
    });
  }

  describe('Unauthenticated access', () => {
    it('allows reading public_settings/general', async () => {
      await seedDoc('public_settings/general', {allowForRegistering: true});

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertSucceeds(getDoc(doc(unauthDb, 'public_settings/general')));
    });

    it('denies writing public_settings/general', async () => {
      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(setDoc(doc(unauthDb, 'public_settings/general'), {allowForRegistering: false}));
    });

    it('denies reading or writing unknown collections', async () => {
      await seedDoc('secrets/doc1', {value: 'top-secret'});

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(unauthDb, 'secrets/doc1')));
      await assertFails(setDoc(doc(unauthDb, 'secrets/doc1'), {value: 'hacked'}));
    });

    it('denies reading and writing users/u1', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false
      });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(unauthDb, 'users/u1')));
      await assertFails(
        setDoc(doc(unauthDb, 'users/u1'), {
          firstName: 'Hacker',
          roles: [],
          isDeleted: false
        })
      );
    });
  });

  describe('Authenticated regular user (u1)', () => {
    it('allows reading own users/u1 document', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertSucceeds(getDoc(doc(u1Db, 'users/u1')));
    });

    it('denies reading another user users/u2 document', async () => {
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false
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
          isDeleted: false
        })
      );
    });

    it('denies creating own users/u1 with elevated roles', async () => {
      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        setDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alice',
          roles: ['ADMIN_CORE_SETTINGS'],
          isDeleted: false
        })
      );
    });

    it('allows updating own firstName without changing roles or isDeleted', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertSucceeds(
        updateDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alicia'
        })
      );
    });

    it('denies updating own roles', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        updateDoc(doc(u1Db, 'users/u1'), {
          roles: ['ADMIN_CORE_SETTINGS']
        })
      );
    });

    it('denies creating own users/u1 when allowForRegistering is false', async () => {
      await seedDoc('public_settings/general', {allowForRegistering: false});

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        setDoc(doc(u1Db, 'users/u1'), {
          firstName: 'Alice',
          roles: [],
          isDeleted: false
        })
      );
    });

    it('denies updating disallowed fields like email or unsafe photoUrl', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        email: 'alice@example.com',
        roles: [],
        isDeleted: false
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), {email: 'hacker@example.com'}));
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), {photoUrl: 'javascript:alert(1)'}));
    });

    it('denies soft-deleted user from updating or deleting own document', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: true
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(updateDoc(doc(u1Db, 'users/u1'), {firstName: 'Alicia'}));
      await assertFails(deleteDoc(doc(u1Db, 'users/u1')));
    });

    it('denies updating own isDeleted flag', async () => {
      await seedDoc('users/u1', {
        firstName: 'Alice',
        roles: [],
        isDeleted: false
      });

      const u1Db = testEnv.authenticatedContext('u1').firestore();
      await assertFails(
        updateDoc(doc(u1Db, 'users/u1'), {
          isDeleted: true
        })
      );
    });
  });

  describe('Admin user (admin1 with ADMIN_CORE_SETTINGS)', () => {
    beforeEach(async () => {
      await seedDoc('users/admin1', {
        firstName: 'Admin',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: false
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false
      });
    });

    it('allows reading, updating, and deleting other users', async () => {
      const adminDb = testEnv.authenticatedContext('admin1').firestore();
      const targetUser = doc(adminDb, 'users/u2');

      await assertSucceeds(getDoc(targetUser));
      await assertSucceeds(
        updateDoc(targetUser, {
          roles: ['ADMIN_PAGE_ACCESS'],
          isDeleted: true
        })
      );
      await assertSucceeds(deleteDoc(targetUser));
    });

    it('allows writing public_settings/general', async () => {
      const adminDb = testEnv.authenticatedContext('admin1').firestore();
      await assertSucceeds(
        setDoc(doc(adminDb, 'public_settings/general'), {
          allowForRegistering: false
        })
      );
    });
  });

  describe('Read-only admin & soft-deleted admin', () => {
    it('allows ADMIN_PAGE_ACCESS to read users but denies writing settings or mutating users', async () => {
      await seedDoc('users/viewerAdmin', {
        firstName: 'Viewer',
        roles: ['ADMIN_PAGE_ACCESS'],
        isDeleted: false
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false
      });

      const viewerDb = testEnv.authenticatedContext('viewerAdmin').firestore();
      await assertSucceeds(getDoc(doc(viewerDb, 'users/u2')));
      await assertFails(setDoc(doc(viewerDb, 'public_settings/general'), {allowForRegistering: false}));
      await assertFails(updateDoc(doc(viewerDb, 'users/u2'), {firstName: 'Hacked'}));
      await assertFails(deleteDoc(doc(viewerDb, 'users/u2')));
    });

    it('denies soft-deleted admin from admin operations', async () => {
      await seedDoc('users/deletedAdmin', {
        firstName: 'DeletedAdmin',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: true
      });
      await seedDoc('users/u2', {
        firstName: 'Bob',
        roles: [],
        isDeleted: false
      });

      const deletedAdminDb = testEnv.authenticatedContext('deletedAdmin').firestore();
      await assertFails(getDoc(doc(deletedAdminDb, 'users/u2')));
      await assertFails(setDoc(doc(deletedAdminDb, 'public_settings/general'), {allowForRegistering: false}));
    });
  });

  describe('public_settings.announcementsEnabled validation', () => {
    beforeEach(async () => {
      await seedDoc('users/admin1', {
        firstName: 'Admin',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: false
      });
    });

    it('allows boolean announcementsEnabled and denies non-boolean values', async () => {
      const adminDb = testEnv.authenticatedContext('admin1').firestore();
      await assertSucceeds(
        setDoc(doc(adminDb, 'public_settings/general'), {
          allowForRegistering: true,
          announcementsEnabled: true
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'public_settings/general'), {
          allowForRegistering: true,
          announcementsEnabled: 'yes'
        })
      );
    });
  });

  describe('announcements collection', () => {
    const validAnnouncement = {
      title: 'Maintenance Notice',
      body: 'Scheduled maintenance tonight.',
      targetMode: 'all',
      targetRoles: [],
      audienceKeys: ['__ALL__'],
      createdAt: new Date()
    };

    beforeEach(async () => {
      await seedDoc('users/annAdmin', {
        firstName: 'Ann',
        roles: ['ADMIN_ANNOUNCEMENTS'],
        isDeleted: false
      });
      await seedDoc('users/coreAdmin', {
        firstName: 'Core',
        roles: ['ADMIN_CORE_SETTINGS'],
        isDeleted: false
      });
      await seedDoc('users/regularUser', {
        firstName: 'Reg',
        roles: [],
        isDeleted: false
      });
      await seedDoc('announcements/a1', validAnnouncement);
      await seedDoc('announcements/a-roles', {
        ...validAnnouncement,
        targetMode: 'roles',
        targetRoles: ['ADMIN_CORE_SETTINGS'],
        audienceKeys: ['ADMIN_CORE_SETTINGS']
      });
      await seedDoc('announcements/a-noroles', {
        ...validAnnouncement,
        targetMode: 'no_roles',
        targetRoles: [],
        audienceKeys: ['__NO_ROLES__']
      });
    });

    it('enforces server-side audience isolation for guests, regular users, role users, and admins', async () => {
      const guestDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(guestDb, 'announcements/a1')));

      const userDb = testEnv.authenticatedContext('regularUser').firestore();
      await assertSucceeds(getDoc(doc(userDb, 'announcements/a1')));
      await assertSucceeds(getDoc(doc(userDb, 'announcements/a-noroles')));
      await assertFails(getDoc(doc(userDb, 'announcements/a-roles')));

      const coreDb = testEnv.authenticatedContext('coreAdmin').firestore();
      await assertSucceeds(getDoc(doc(coreDb, 'announcements/a1')));
      await assertSucceeds(getDoc(doc(coreDb, 'announcements/a-roles')));
      await assertFails(getDoc(doc(coreDb, 'announcements/a-noroles')));

      const annAdminDb = testEnv.authenticatedContext('annAdmin').firestore();
      await assertSucceeds(getDoc(doc(annAdminDb, 'announcements/a1')));
      await assertSucceeds(getDoc(doc(annAdminDb, 'announcements/a-roles')));
      await assertSucceeds(getDoc(doc(annAdminDb, 'announcements/a-noroles')));
    });

    it('allows ADMIN_ANNOUNCEMENTS to create and delete valid announcements, denies update', async () => {
      const adminDb = testEnv.authenticatedContext('annAdmin').firestore();
      await assertSucceeds(setDoc(doc(adminDb, 'announcements/a2'), validAnnouncement));
      await assertFails(updateDoc(doc(adminDb, 'announcements/a2'), {title: 'Edited'}));
      await assertSucceeds(deleteDoc(doc(adminDb, 'announcements/a2')));
    });

    it('denies regular users, author fields, mismatched audienceKeys, and invalid schemas when creating announcements', async () => {
      const userDb = testEnv.authenticatedContext('regularUser').firestore();
      await assertFails(setDoc(doc(userDb, 'announcements/a3'), validAnnouncement));

      const adminDb = testEnv.authenticatedContext('annAdmin').firestore();
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-empty'), {...validAnnouncement, title: ''}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-long'), {...validAnnouncement, title: 'x'.repeat(121)}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-body'), {...validAnnouncement, body: 'x'.repeat(1001)}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-mode'), {...validAnnouncement, targetMode: 'invalid'}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-extra'), {...validAnnouncement, createdByName: 'Leak'}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-ws-title'), {...validAnnouncement, title: '   '}));
      await assertFails(setDoc(doc(adminDb, 'announcements/bad-ws-body'), {...validAnnouncement, body: '   '}));
      await assertFails(
        setDoc(doc(adminDb, 'announcements/bad-empty-roles'), {
          ...validAnnouncement,
          targetMode: 'roles',
          targetRoles: [],
          audienceKeys: []
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'announcements/bad-audience'), {
          ...validAnnouncement,
          targetMode: 'all',
          audienceKeys: ['__NO_ROLES__']
        })
      );
      await assertFails(
        setDoc(doc(adminDb, 'announcements/bad-createdAt'), {...validAnnouncement, createdAt: '2026-01-01'})
      );
    });
  });

  describe('announcementAudit collection (admin-only)', () => {
    const validAudit = {
      createdByUid: 'annAdmin',
      createdByName: 'Admin Local (admin@local.test)',
      createdAt: new Date()
    };

    beforeEach(async () => {
      await seedDoc('users/annAdmin', {firstName: 'Ann', roles: ['ADMIN_ANNOUNCEMENTS'], isDeleted: false});
      await seedDoc('users/regularUser', {firstName: 'Reg', roles: [], isDeleted: false});
      await seedDoc('announcementAudit/a1', validAudit);
    });

    it('allows only ADMIN_ANNOUNCEMENTS to read, create, and delete audit records; denies regular users', async () => {
      const userDb = testEnv.authenticatedContext('regularUser').firestore();
      await assertFails(getDoc(doc(userDb, 'announcementAudit/a1')));
      await assertFails(setDoc(doc(userDb, 'announcementAudit/a2'), {...validAudit, createdByUid: 'regularUser'}));
      await assertFails(deleteDoc(doc(userDb, 'announcementAudit/a1')));

      const adminDb = testEnv.authenticatedContext('annAdmin').firestore();
      await assertSucceeds(getDoc(doc(adminDb, 'announcementAudit/a1')));
      await assertSucceeds(setDoc(doc(adminDb, 'announcementAudit/a2'), validAudit));
      await assertFails(updateDoc(doc(adminDb, 'announcementAudit/a2'), {createdByName: 'Changed'}));
      await assertFails(
        setDoc(doc(adminDb, 'announcementAudit/bad-author'), {...validAudit, createdByName: 'x'.repeat(151)})
      );
      await assertSucceeds(deleteDoc(doc(adminDb, 'announcementAudit/a2')));
    });
  });

  describe('users/{uid}/announcementReads subcollection', () => {
    beforeEach(async () => {
      await seedDoc('users/u1', {firstName: 'Alice', roles: [], isDeleted: false});
      await seedDoc('users/u2', {firstName: 'Bob', roles: [], isDeleted: false});
    });

    it('allows owner full CRUD with valid schema and denies other users or invalid readAt', async () => {
      const u1Db = testEnv.authenticatedContext('u1').firestore();
      const u2Db = testEnv.authenticatedContext('u2').firestore();
      const readRefU1 = doc(u1Db, 'users/u1/announcementReads/a1');

      await assertSucceeds(setDoc(readRefU1, {announcementId: 'a1', readAt: new Date()}));
      await assertSucceeds(getDoc(readRefU1));
      await assertSucceeds(updateDoc(readRefU1, {readAt: new Date()}));
      await assertFails(setDoc(doc(u1Db, 'users/u1/announcementReads/a3'), {announcementId: 'a3', readAt: 'now'}));
      await assertFails(getDoc(doc(u2Db, 'users/u1/announcementReads/a1')));
      await assertFails(setDoc(doc(u2Db, 'users/u1/announcementReads/a2'), {announcementId: 'a2', readAt: new Date()}));
      await assertSucceeds(deleteDoc(readRefU1));
    });
  });
});
