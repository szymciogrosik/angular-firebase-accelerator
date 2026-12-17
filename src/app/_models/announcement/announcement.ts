import {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
  Timestamp
} from '@angular/fire/firestore';

export type AnnouncementTargetMode = 'all' | 'roles' | 'no_roles';

export const AUDIENCE_ALL = '__ALL__';
export const AUDIENCE_NO_ROLES = '__NO_ROLES__';

export function buildAudienceKeys(
  targetMode: AnnouncementTargetMode,
  targetRoles: readonly string[]
): readonly string[] {
  if (targetMode === 'all') {
    return [AUDIENCE_ALL];
  }
  if (targetMode === 'no_roles') {
    return [AUDIENCE_NO_ROLES];
  }
  return [...targetRoles];
}

export function buildUserAudienceKeys(userRoles: readonly string[]): readonly string[] {
  if (userRoles.length === 0) {
    return [AUDIENCE_ALL, AUDIENCE_NO_ROLES];
  }
  return [AUDIENCE_ALL, ...userRoles.slice(0, 29)];
}

export interface Announcement {
  readonly id?: string;
  readonly title: string;
  readonly body: string;
  readonly targetMode: AnnouncementTargetMode;
  readonly targetRoles: readonly string[];
  readonly audienceKeys?: readonly string[];
  readonly createdAt: Timestamp;
}

export interface AnnouncementAudit {
  readonly id?: string;
  readonly createdByUid: string;
  readonly createdByName: string;
  readonly createdAt: Timestamp;
}

export interface AnnouncementRead {
  readonly announcementId: string;
  readonly readAt: Timestamp;
}

export interface AnnouncementWithReadState extends Announcement {
  readonly id: string;
  readonly isRead: boolean;
}

export interface AdminAnnouncementItem extends Announcement {
  readonly id: string;
  readonly createdByName?: string;
}

export const announcementConverter: FirestoreDataConverter<Announcement> = {
  toFirestore(announcement: Announcement): DocumentData {
    const audienceKeys =
      announcement.audienceKeys ?? buildAudienceKeys(announcement.targetMode, announcement.targetRoles);
    return {
      title: announcement.title,
      body: announcement.body,
      targetMode: announcement.targetMode,
      targetRoles: [...announcement.targetRoles],
      audienceKeys: [...audienceKeys],
      createdAt: announcement.createdAt
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): Announcement {
    const data = snapshot.data(options);
    const targetMode: AnnouncementTargetMode =
      data['targetMode'] === 'all' || data['targetMode'] === 'roles' || data['targetMode'] === 'no_roles'
        ? data['targetMode']
        : 'all';
    const targetRoles = Array.isArray(data['targetRoles']) ? [...data['targetRoles']] : [];
    const audienceKeys = Array.isArray(data['audienceKeys'])
      ? [...data['audienceKeys']]
      : [...buildAudienceKeys(targetMode, targetRoles)];
    return {
      id: snapshot.id,
      title: typeof data['title'] === 'string' ? data['title'] : '',
      body: typeof data['body'] === 'string' ? data['body'] : '',
      targetMode,
      targetRoles,
      audienceKeys,
      createdAt: data['createdAt'] as Timestamp
    };
  }
};

export const announcementAuditConverter: FirestoreDataConverter<AnnouncementAudit> = {
  toFirestore(audit: AnnouncementAudit): DocumentData {
    return {
      createdByUid: audit.createdByUid,
      createdByName: audit.createdByName,
      createdAt: audit.createdAt
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): AnnouncementAudit {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      createdByUid: typeof data['createdByUid'] === 'string' ? data['createdByUid'] : '',
      createdByName: typeof data['createdByName'] === 'string' ? data['createdByName'] : '',
      createdAt: data['createdAt'] as Timestamp
    };
  }
};

export const announcementReadConverter: FirestoreDataConverter<AnnouncementRead> = {
  toFirestore(read: AnnouncementRead): DocumentData {
    return {
      announcementId: read.announcementId,
      readAt: read.readAt
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): AnnouncementRead {
    const data = snapshot.data(options);
    return {
      announcementId: typeof data['announcementId'] === 'string' ? data['announcementId'] : snapshot.id,
      readAt: data['readAt'] as Timestamp
    };
  }
};
