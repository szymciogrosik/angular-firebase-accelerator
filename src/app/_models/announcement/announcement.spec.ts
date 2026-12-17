import {QueryDocumentSnapshot, Timestamp} from '@angular/fire/firestore';
import {
  announcementAuditConverter,
  announcementConverter,
  announcementReadConverter,
  AUDIENCE_ALL,
  AUDIENCE_NO_ROLES,
  buildAudienceKeys,
  buildUserAudienceKeys
} from './announcement';

describe('announcementConverter, announcementAuditConverter & announcementReadConverter', () => {
  it('builds audienceKeys for announcements and users', () => {
    expect(buildAudienceKeys('all', [])).toEqual([AUDIENCE_ALL]);
    expect(buildAudienceKeys('no_roles', [])).toEqual([AUDIENCE_NO_ROLES]);
    expect(buildAudienceKeys('roles', ['ADMIN_CORE_SETTINGS'])).toEqual(['ADMIN_CORE_SETTINGS']);
    expect(buildUserAudienceKeys([])).toEqual([AUDIENCE_ALL, AUDIENCE_NO_ROLES]);
    expect(buildUserAudienceKeys(['ADMIN_CORE_SETTINGS'])).toEqual([AUDIENCE_ALL, 'ADMIN_CORE_SETTINGS']);
  });

  it('converts Announcement to and from Firestore without author fields', () => {
    const now = Timestamp.fromDate(new Date('2026-06-01T12:00:00Z'));
    const firestoreData = announcementConverter.toFirestore({
      id: 'ignored',
      title: 'Release v2',
      body: 'New **features** live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      createdAt: now
    });

    expect(firestoreData).toEqual({
      title: 'Release v2',
      body: 'New **features** live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      audienceKeys: ['ADMIN_CORE_SETTINGS'],
      createdAt: now
    });

    const snapshot = {
      id: 'ann-1',
      data: () => firestoreData
    } as unknown as QueryDocumentSnapshot;

    expect(announcementConverter.fromFirestore(snapshot, {})).toEqual({
      id: 'ann-1',
      title: 'Release v2',
      body: 'New **features** live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      audienceKeys: ['ADMIN_CORE_SETTINGS'],
      createdAt: now
    });
  });

  it('converts AnnouncementAudit to and from Firestore', () => {
    const now = Timestamp.fromDate(new Date('2026-06-01T12:00:00Z'));
    const firestoreData = announcementAuditConverter.toFirestore({
      id: 'ignored',
      createdByUid: 'admin-1',
      createdByName: 'Admin Local (admin@local.test)',
      createdAt: now
    });

    expect(firestoreData).toEqual({
      createdByUid: 'admin-1',
      createdByName: 'Admin Local (admin@local.test)',
      createdAt: now
    });

    const snapshot = {
      id: 'ann-1',
      data: () => firestoreData
    } as unknown as QueryDocumentSnapshot;

    expect(announcementAuditConverter.fromFirestore(snapshot, {})).toEqual({
      id: 'ann-1',
      createdByUid: 'admin-1',
      createdByName: 'Admin Local (admin@local.test)',
      createdAt: now
    });
  });

  it('falls back safely when Firestore Announcement fields are malformed', () => {
    const snapshot = {
      id: 'ann-bad',
      data: () => ({
        title: 123,
        body: null,
        targetMode: 'unknown',
        targetRoles: 'not-array',
        createdAt: Timestamp.now()
      })
    } as unknown as QueryDocumentSnapshot;

    const result = announcementConverter.fromFirestore(snapshot, {});
    expect(result.id).toBe('ann-bad');
    expect(result.title).toBe('');
    expect(result.body).toBe('');
    expect(result.targetMode).toBe('all');
    expect(result.targetRoles).toEqual([]);
  });

  it('converts AnnouncementRead to and from Firestore with fallback to snapshot.id', () => {
    const now = Timestamp.fromDate(new Date('2026-06-01T12:00:00Z'));
    expect(announcementReadConverter.toFirestore({announcementId: 'a1', readAt: now})).toEqual({
      announcementId: 'a1',
      readAt: now
    });

    const snapshot = {
      id: 'a2',
      data: () => ({readAt: now})
    } as unknown as QueryDocumentSnapshot;

    expect(announcementReadConverter.fromFirestore(snapshot, {})).toEqual({
      announcementId: 'a2',
      readAt: now
    });
  });
});
