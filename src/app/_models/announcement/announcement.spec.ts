import {QueryDocumentSnapshot, Timestamp} from '@angular/fire/firestore';
import {announcementConverter, announcementReadConverter} from './announcement';

describe('announcementConverter & announcementReadConverter', () => {
  it('converts Announcement to and from Firestore', () => {
    const now = Timestamp.fromDate(new Date('2026-06-01T12:00:00Z'));
    const firestoreData = announcementConverter.toFirestore({
      id: 'ignored',
      title: 'Release v2',
      body: 'New features live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      createdAt: now,
      createdByUid: 'admin-1'
    });

    expect(firestoreData).toEqual({
      title: 'Release v2',
      body: 'New features live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      createdAt: now,
      createdByUid: 'admin-1'
    });

    const snapshot = {
      id: 'ann-1',
      data: () => firestoreData
    } as unknown as QueryDocumentSnapshot;

    expect(announcementConverter.fromFirestore(snapshot, {})).toEqual({
      id: 'ann-1',
      title: 'Release v2',
      body: 'New features live',
      targetMode: 'roles',
      targetRoles: ['ADMIN_CORE_SETTINGS'],
      createdAt: now,
      createdByUid: 'admin-1'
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
        createdAt: Timestamp.now(),
        createdByUid: 42
      })
    } as unknown as QueryDocumentSnapshot;

    const result = announcementConverter.fromFirestore(snapshot, {});
    expect(result.id).toBe('ann-bad');
    expect(result.title).toBe('');
    expect(result.body).toBe('');
    expect(result.targetMode).toBe('all');
    expect(result.targetRoles).toEqual([]);
    expect(result.createdByUid).toBe('');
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
