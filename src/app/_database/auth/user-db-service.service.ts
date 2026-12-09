import {inject, Injectable, Injector, runInInjectionContext} from '@angular/core';
import {
  addDoc,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  Firestore,
  getDocs,
  limit,
  orderBy,
  query,
  QueryConstraint,
  QueryDocumentSnapshot,
  setDoc,
  startAfter,
  updateDoc,
  where
} from '@angular/fire/firestore';
import {CustomUser} from '../../_models/user/custom-user';
import {Observable} from 'rxjs';
import {userConverter} from './user.converter';

export interface UsersPage {
  readonly items: ReadonlyArray<CustomUser>;
  readonly lastCursor: QueryDocumentSnapshot<CustomUser> | null;
  readonly hasMore: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UserDbService {
  private dbPathBase = 'users';
  private readonly firestore = inject(Firestore);
  private readonly injector = inject(Injector);

  public getUser(uid: string, _email?: string): Observable<CustomUser | undefined> {
    return runInInjectionContext(this.injector, () => {
      const docRef = doc(this.firestore, `${this.dbPathBase}/${uid}`).withConverter(userConverter);
      return docData(docRef);
    });
  }

  public getUserByEmail(email: string): Observable<CustomUser[]> {
    return runInInjectionContext(this.injector, () => {
      const usersRef = collection(this.firestore, this.dbPathBase).withConverter(userConverter);
      const q = query(usersRef, where('email', '==', email));
      return collectionData(q);
    });
  }

  public getAll(maxLimit = 200): Observable<CustomUser[]> {
    return runInInjectionContext(this.injector, () => {
      const usersRef = collection(this.firestore, this.dbPathBase).withConverter(userConverter);
      const q = query(usersRef, orderBy('email'), limit(maxLimit));
      return collectionData(q);
    });
  }

  public async getPage(pageSize = 25, cursor?: QueryDocumentSnapshot<CustomUser> | null): Promise<UsersPage> {
    return runInInjectionContext(this.injector, async () => {
      const usersRef = collection(this.firestore, this.dbPathBase).withConverter(userConverter);
      const constraints: QueryConstraint[] = [orderBy('email'), limit(pageSize + 1)];
      if (cursor) {
        constraints.splice(1, 0, startAfter(cursor));
      }
      const snapshot = await getDocs(query(usersRef, ...constraints));
      const docs = snapshot.docs;
      const hasMore = docs.length > pageSize;
      const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
      return {
        items: pageDocs.map(d => d.data()),
        lastCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
        hasMore
      };
    });
  }

  public delete(id: string): Promise<void> {
    const docRef = doc(this.firestore, `${this.dbPathBase}/${id}`);
    return deleteDoc(docRef);
  }

  public update(docId: string, updatedUser: Partial<CustomUser>): Promise<void> {
    const {id: _id, uid: _uid, ...dataToSave} = updatedUser as Record<string, unknown>;
    const docRef = doc(this.firestore, `${this.dbPathBase}/${docId}`);
    return updateDoc(docRef, dataToSave);
  }

  public async create(newUser: CustomUser): Promise<void> {
    const docId = newUser.uid || newUser.id;
    if (docId) {
      const docRef = doc(this.firestore, `${this.dbPathBase}/${docId}`).withConverter(userConverter);
      await setDoc(docRef, newUser);
    } else {
      const usersRef = collection(this.firestore, this.dbPathBase).withConverter(userConverter);
      await addDoc(usersRef, newUser);
    }
  }
}
