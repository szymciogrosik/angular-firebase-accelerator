import {inject, Injectable} from '@angular/core';
import {
  collection,
  collectionData,
  doc,
  Firestore,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
  where,
  writeBatch
} from '@angular/fire/firestore';
import {Observable} from 'rxjs';
import {
  Announcement,
  AnnouncementAudit,
  announcementAuditConverter,
  announcementConverter,
  AnnouncementRead,
  announcementReadConverter,
  AnnouncementTargetMode,
  buildAudienceKeys
} from '../../_models/announcement/announcement';

export interface CreateAnnouncementPayload {
  readonly title: string;
  readonly body: string;
  readonly targetMode: AnnouncementTargetMode;
  readonly targetRoles: readonly string[];
  readonly createdByUid: string;
  readonly createdByName: string;
}

@Injectable({
  providedIn: 'root'
})
export class AnnouncementDataService {
  private readonly firestore = inject(Firestore);

  private get announcementsCollection() {
    return collection(this.firestore, 'announcements').withConverter(announcementConverter);
  }

  private get announcementAuditsCollection() {
    return collection(this.firestore, 'announcementAudit').withConverter(announcementAuditConverter);
  }

  private userReadsCollection(uid: string) {
    return collection(this.firestore, `users/${uid}/announcementReads`).withConverter(announcementReadConverter);
  }

  getLatestAnnouncements$(maxCount = 50, audienceKeys?: readonly string[]): Observable<readonly Announcement[]> {
    const q =
      audienceKeys && audienceKeys.length > 0
        ? query(
            this.announcementsCollection,
            where('audienceKeys', 'array-contains-any', [...audienceKeys]),
            orderBy('createdAt', 'desc'),
            limit(maxCount)
          )
        : query(this.announcementsCollection, orderBy('createdAt', 'desc'), limit(maxCount));
    return collectionData(q);
  }

  getLatestAudits$(maxCount = 50): Observable<readonly AnnouncementAudit[]> {
    const q = query(this.announcementAuditsCollection, orderBy('createdAt', 'desc'), limit(maxCount));
    return collectionData(q);
  }

  getUserReads$(uid: string): Observable<readonly AnnouncementRead[]> {
    return collectionData(this.userReadsCollection(uid));
  }

  async createAnnouncement(payload: CreateAnnouncementPayload): Promise<void> {
    const now = Timestamp.now();
    const announcementRef = doc(this.announcementsCollection);
    const auditRef = doc(this.firestore, `announcementAudit/${announcementRef.id}`).withConverter(
      announcementAuditConverter
    );

    const batch = writeBatch(this.firestore);
    batch.set(announcementRef, {
      title: payload.title,
      body: payload.body,
      targetMode: payload.targetMode,
      targetRoles: [...payload.targetRoles],
      audienceKeys: buildAudienceKeys(payload.targetMode, payload.targetRoles),
      createdAt: now
    });
    batch.set(auditRef, {
      createdByUid: payload.createdByUid,
      createdByName: payload.createdByName,
      createdAt: now
    });
    await batch.commit();
  }

  async deleteAnnouncement(id: string): Promise<void> {
    const batch = writeBatch(this.firestore);
    batch.delete(doc(this.firestore, `announcements/${id}`));
    batch.delete(doc(this.firestore, `announcementAudit/${id}`));
    await batch.commit();
  }

  async markAsRead(uid: string, announcementId: string): Promise<void> {
    const docRef = doc(this.firestore, `users/${uid}/announcementReads/${announcementId}`).withConverter(
      announcementReadConverter
    );
    await setDoc(docRef, {
      announcementId,
      readAt: Timestamp.now()
    });
  }

  async markAllAsRead(uid: string, announcementIds: readonly string[]): Promise<void> {
    if (announcementIds.length === 0) {
      return;
    }
    const now = Timestamp.now();
    const batchSize = 500;
    for (let i = 0; i < announcementIds.length; i += batchSize) {
      const batch = writeBatch(this.firestore);
      const chunk = announcementIds.slice(i, i + batchSize);
      for (const announcementId of chunk) {
        const docRef = doc(this.firestore, `users/${uid}/announcementReads/${announcementId}`).withConverter(
          announcementReadConverter
        );
        batch.set(docRef, {
          announcementId,
          readAt: now
        });
      }
      await batch.commit();
    }
  }

  async deleteAllUserReads(uid: string): Promise<void> {
    const snapshot = await getDocs(this.userReadsCollection(uid));
    if (snapshot.empty) {
      return;
    }
    const batchSize = 500;
    for (let i = 0; i < snapshot.docs.length; i += batchSize) {
      const batch = writeBatch(this.firestore);
      const chunk = snapshot.docs.slice(i, i + batchSize);
      for (const readDoc of chunk) {
        batch.delete(readDoc.ref);
      }
      await batch.commit();
    }
  }
}
