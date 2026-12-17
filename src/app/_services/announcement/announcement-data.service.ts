import {inject, Injectable} from '@angular/core';
import {
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  Firestore,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  Timestamp,
  writeBatch
} from '@angular/fire/firestore';
import {Observable} from 'rxjs';
import {
  Announcement,
  announcementConverter,
  AnnouncementRead,
  announcementReadConverter,
  AnnouncementTargetMode
} from '../../_models/announcement/announcement';

export interface CreateAnnouncementPayload {
  readonly title: string;
  readonly body: string;
  readonly targetMode: AnnouncementTargetMode;
  readonly targetRoles: readonly string[];
  readonly createdByUid: string;
  readonly createdByName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AnnouncementDataService {
  private readonly firestore = inject(Firestore);

  private get announcementsCollection() {
    return collection(this.firestore, 'announcements').withConverter(announcementConverter);
  }

  private userReadsCollection(uid: string) {
    return collection(this.firestore, `users/${uid}/announcementReads`).withConverter(announcementReadConverter);
  }

  getLatestAnnouncements$(maxCount = 50): Observable<readonly Announcement[]> {
    const q = query(this.announcementsCollection, orderBy('createdAt', 'desc'), limit(maxCount));
    return collectionData(q);
  }

  getUserReads$(uid: string): Observable<readonly AnnouncementRead[]> {
    return collectionData(this.userReadsCollection(uid));
  }

  async createAnnouncement(payload: CreateAnnouncementPayload): Promise<void> {
    await addDoc(this.announcementsCollection, {
      title: payload.title,
      body: payload.body,
      targetMode: payload.targetMode,
      targetRoles: [...payload.targetRoles],
      createdAt: Timestamp.now(),
      createdByUid: payload.createdByUid,
      ...(payload.createdByName ? {createdByName: payload.createdByName} : {})
    });
  }

  async deleteAnnouncement(id: string): Promise<void> {
    const docRef = doc(this.firestore, `announcements/${id}`);
    await deleteDoc(docRef);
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
