import {
  DocumentData,
  FirestoreDataConverter,
  QueryDocumentSnapshot,
  SnapshotOptions,
  Timestamp
} from '@angular/fire/firestore';

export type AnnouncementTargetMode = 'all' | 'roles' | 'no_roles';

export interface Announcement {
  readonly id?: string;
  readonly title: string;
  readonly body: string;
  readonly targetMode: AnnouncementTargetMode;
  readonly targetRoles: readonly string[];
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
    return {
      title: announcement.title,
      body: announcement.body,
      targetMode: announcement.targetMode,
      targetRoles: [...announcement.targetRoles],
      createdAt: announcement.createdAt
    };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot, options: SnapshotOptions): Announcement {
    const data = snapshot.data(options);
    return {
      id: snapshot.id,
      title: typeof data['title'] === 'string' ? data['title'] : '',
      body: typeof data['body'] === 'string' ? data['body'] : '',
      targetMode:
        data['targetMode'] === 'all' || data['targetMode'] === 'roles' || data['targetMode'] === 'no_roles'
          ? data['targetMode']
          : 'all',
      targetRoles: Array.isArray(data['targetRoles']) ? [...data['targetRoles']] : [],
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
