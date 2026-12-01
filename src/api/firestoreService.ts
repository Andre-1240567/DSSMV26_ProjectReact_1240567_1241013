import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { createMovieListEntity } from '../models/MovieListModel';
import { MovieList, Rating, SavedMovie, WatchStatus } from '../types';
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

function parseWatchStatus(rawStatus: unknown): WatchStatus {
  if (
    rawStatus === WatchStatus.PLAN_TO_WATCH ||
    rawStatus === WatchStatus.WATCHING ||
    rawStatus === WatchStatus.WATCHED ||
    rawStatus === WatchStatus.FAVORITE
  ) {
    return rawStatus;
  }
  return WatchStatus.PLAN_TO_WATCH;
}

function parseRatingFromDoc(data: Record<string, unknown>, docId: string): Rating | undefined {
  if (typeof data.ratingScore === 'number' && data.ratingScore > 0) {
    return {
      ratingId: typeof data.ratingId === 'string' ? data.ratingId : `${docId}_rating`,
      score: data.ratingScore,
      comment: typeof data.ratingComment === 'string' ? data.ratingComment : '',
      createdAt: parseFirestoreDate(data.createdAt),
    };
  }
  return undefined;
}

/**
 * Cloud Firestore Service for Movie Lists & Profile Statistics (US2, US7).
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

  async getUserStatsData(
    userId: string
  ): Promise<{ listsCount: number; savedMovies: SavedMovie[] }> {
    const listsSnap = await getDocs(collection(db, 'users', userId, 'lists'));
    const listIds: string[] = [];

    listsSnap.forEach((docSnap) => {
      listIds.push(docSnap.id);
    });

    const movieSnapshots = await Promise.all(
      listIds.map((listId) => getDocs(collection(db, 'users', userId, 'lists', listId, 'movies')))
    );

    const savedMovies: SavedMovie[] = [];
    for (const moviesSnap of movieSnapshots) {
      moviesSnap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const title = typeof data.title === 'string' ? data.title.trim() : '';
        if (!title) return;

        savedMovies.push({
          internalId: typeof data.internalId === 'string' ? data.internalId : docSnap.id,
          tmdbId: typeof data.tmdbId === 'number' ? data.tmdbId : 0,
          title,
          posterPath: typeof data.posterPath === 'string' && data.posterPath ? data.posterPath : null,
          releaseYear: typeof data.releaseYear === 'number' ? data.releaseYear : 0,
          overview: typeof data.overview === 'string' ? data.overview : '',
          status: parseWatchStatus(data.status),
          rating: parseRatingFromDoc(data, docSnap.id),
          addedAt: parseFirestoreDate(data.createdAt),
        });
      });
    }

    return {
      listsCount: listIds.length,
      savedMovies,
    };
  },
};
