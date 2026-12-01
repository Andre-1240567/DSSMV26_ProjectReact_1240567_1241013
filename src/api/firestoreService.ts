import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { createMovieListEntity } from '../models/MovieListModel';
import { MovieList } from '../types';
import { db } from './firebaseConfig';

function parseFirestoreDate(rawDate: unknown): string {
  if (rawDate instanceof Timestamp) {
    return rawDate.toDate().toISOString();
  }
  if (rawDate instanceof Date) {
    return rawDate.toISOString();
  }
  if (typeof rawDate === 'string' && rawDate.length > 0) {
    return rawDate;
  }
  return new Date().toISOString();
}

/**
 * Cloud Firestore Service for Movie Lists CRUD (US2).
 * Maintains full schema parity with ProjectDroid (`users/{uid}/lists/{listId}`).
 */
export const FirestoreService = {
  subscribeToUserLists(
    userId: string,
    onSuccess: (lists: MovieList[]) => void,
    onError?: (message: string) => void
  ): Unsubscribe {
    const listsRef = collection(db, 'users', userId, 'lists');
    const listsQuery = query(listsRef, orderBy('createdAt', 'desc'));

    return onSnapshot(
      listsQuery,
      (snapshot) => {
        const lists: MovieList[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as {
            listId?: string;
            name?: string;
            createdAt?: unknown;
          };

          const id = data.listId ?? docSnap.id;
          const name = data.name?.trim();
          if (id && name) {
            lists.push({
              listId: id,
              name,
              createdAt: parseFirestoreDate(data.createdAt),
            });
          }
        });
        onSuccess(lists);
      },
      (error) => {
        onError?.(error.message || 'Erro ao sincronizar listas com o Firestore.');
      }
    );
  },

  async createList(userId: string, rawName: string): Promise<MovieList> {
    const listEntity = createMovieListEntity(rawName);
    const listDocRef = doc(db, 'users', userId, 'lists', listEntity.listId);

    await setDoc(listDocRef, {
      listId: listEntity.listId,
      name: listEntity.name,
      createdAt: Timestamp.fromDate(new Date(listEntity.createdAt)),
    });

    return listEntity;
  },

  async deleteList(userId: string, listId: string): Promise<void> {
    const listDocRef = doc(db, 'users', userId, 'lists', listId);
    await deleteDoc(listDocRef);
  },
};
