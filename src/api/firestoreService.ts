import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { buildListMembership } from '../models/ListMembership';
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

function mapDocToSavedMovie(docSnap: QueryDocumentSnapshot): SavedMovie | null {
  const data = docSnap.data() as Record<string, unknown>;
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) return null;

  return {
    internalId: typeof data.internalId === 'string' ? data.internalId : docSnap.id,
    tmdbId: typeof data.tmdbId === 'number' ? data.tmdbId : 0,
    title,
    posterPath: typeof data.posterPath === 'string' && data.posterPath ? data.posterPath : null,
    releaseYear: typeof data.releaseYear === 'number' ? data.releaseYear : 0,
    overview: typeof data.overview === 'string' ? data.overview : '',
    status: parseWatchStatus(data.status),
    rating: parseRatingFromDoc(data, docSnap.id),
    addedAt: parseFirestoreDate(data.createdAt),
  };
}

/**
 * Every copy of a TMDB movie across the user's lists. Each list stores its own
 * copy, so ratings must be written to all of them to stay in sync.
 */
async function findMovieCopies(userId: string, tmdbId: number): Promise<QueryDocumentSnapshot[]> {
  const listsSnap = await getDocs(collection(db, 'users', userId, 'lists'));
  const snapshots = await Promise.all(
    listsSnap.docs.map((listDoc) =>
      getDocs(
        query(collection(db, 'users', userId, 'lists', listDoc.id, 'movies'), where('tmdbId', '==', tmdbId))
      )
    )
  );
  return snapshots.flatMap((snap) => snap.docs);
}

function ratingFields(rating: Rating): Record<string, unknown> {
  return { ratingScore: rating.score, ratingComment: rating.comment, ratingId: rating.ratingId };
}

/**
 * Cloud Firestore Service for Movie Lists, Saved Movies & Ratings (US2, US3, US7).
 * Maintains full schema parity with ProjectDroid (`users/{uid}/lists/{listId}/movies/{internalId}`).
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

  subscribeToListMovies(
    userId: string,
    listId: string,
    onSuccess: (movies: SavedMovie[]) => void,
    onError?: (message: string) => void
  ): Unsubscribe {
    const moviesRef = collection(db, 'users', userId, 'lists', listId, 'movies');
    const moviesQuery = query(moviesRef, orderBy('createdAt', 'desc'));

    return onSnapshot(
      moviesQuery,
      (snapshot) => {
        const movies: SavedMovie[] = [];
        snapshot.forEach((docSnap) => {
          const parsed = mapDocToSavedMovie(docSnap);
          if (parsed) movies.push(parsed);
        });
        onSuccess(movies);
      },
      (error) => {
        onError?.(error.message || 'Erro ao sincronizar filmes da lista.');
      }
    );
  },

  /**
   * Adds a movie to a list. If it was added with a rating, the rating is copied to the
   * same movie in other lists; otherwise it inherits an existing rating from them.
   */
  async addMovieToList(userId: string, listId: string, movie: SavedMovie): Promise<void> {
    const movieDocRef = doc(db, 'users', userId, 'lists', listId, 'movies', movie.internalId);
    const payload: Record<string, unknown> = {
      internalId: movie.internalId,
      tmdbId: movie.tmdbId,
      title: movie.title,
      releaseYear: movie.releaseYear,
      overview: movie.overview ?? '',
      status: movie.status ?? WatchStatus.PLAN_TO_WATCH,
      posterPath: movie.posterPath ?? '',
      createdAt: Timestamp.fromDate(new Date(movie.addedAt)),
    };

    if (movie.rating) {
      Object.assign(payload, ratingFields(movie.rating));
    } else if (movie.tmdbId > 0) {
      const existing = (await findMovieCopies(userId, movie.tmdbId))
        .map((copy) => parseRatingFromDoc(copy.data() as Record<string, unknown>, copy.id))
        .find((rating): rating is Rating => rating !== undefined);
      if (existing) Object.assign(payload, ratingFields(existing));
    }

    await setDoc(movieDocRef, payload);

    if (movie.rating && movie.tmdbId > 0) {
      await this.updateMovieRating(userId, listId, movie, movie.rating);
    }
  },

  /**
   * Saves a rating on this movie and on every copy of the same TMDB movie in the
   * user's other lists, in one atomic batch. Movies without a TMDB id (added
   * manually) only update their own document.
   */
  async updateMovieRating(
    userId: string,
    listId: string,
    movie: Pick<SavedMovie, 'internalId' | 'tmdbId'>,
    rating: Rating
  ): Promise<void> {
    const movieDocRef = doc(db, 'users', userId, 'lists', listId, 'movies', movie.internalId);
    if (movie.tmdbId <= 0) {
      await updateDoc(movieDocRef, ratingFields(rating));
      return;
    }

    const batch = writeBatch(db);
    batch.update(movieDocRef, ratingFields(rating));
    for (const copy of await findMovieCopies(userId, movie.tmdbId)) {
      if (copy.ref.path !== movieDocRef.path) batch.update(copy.ref, ratingFields(rating));
    }
    await batch.commit();
  },

  /** Updates the rating on every copy of a TMDB movie across all user lists, if any exist. */
  async updateRatingAcrossLists(userId: string, tmdbId: number, rating: Rating): Promise<number> {
    if (tmdbId <= 0) return 0;
    const copies = await findMovieCopies(userId, tmdbId);
    if (copies.length === 0) return 0;

    const batch = writeBatch(db);
    for (const copy of copies) {
      batch.update(copy.ref, ratingFields(rating));
    }
    await batch.commit();
    return copies.length;
  },

  /** TMDB id to the names of the user's lists containing that movie (search pills). */
  async getMovieListMembership(userId: string): Promise<Record<number, string[]>> {
    const listsSnap = await getDocs(collection(db, 'users', userId, 'lists'));
    const lists = await Promise.all(
      listsSnap.docs.map(async (listDoc) => {
        const moviesSnap = await getDocs(collection(db, 'users', userId, 'lists', listDoc.id, 'movies'));
        const name = (listDoc.data() as { name?: string }).name?.trim() || 'Lista';
        return {
          listName: name,
          tmdbIds: moviesSnap.docs.map((movieDoc) => (movieDoc.data() as { tmdbId?: number }).tmdbId ?? 0),
        };
      })
    );
    return buildListMembership(lists);
  },

  /** True if the TMDB movie is still saved in at least one of the user's lists. */
  async isMovieInAnyList(userId: string, tmdbId: number): Promise<boolean> {
    return (await findMovieCopies(userId, tmdbId)).length > 0;
  },

  async updateMovieStatus(
    userId: string,
    listId: string,
    internalId: string,
    status: WatchStatus
  ): Promise<void> {
    const movieDocRef = doc(db, 'users', userId, 'lists', listId, 'movies', internalId);
    await updateDoc(movieDocRef, { status });
  },

  async removeMovieFromList(userId: string, listId: string, internalId: string): Promise<void> {
    const movieDocRef = doc(db, 'users', userId, 'lists', listId, 'movies', internalId);
    await deleteDoc(movieDocRef);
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
        const parsed = mapDocToSavedMovie(docSnap);
        if (parsed) savedMovies.push(parsed);
      });
    }

    return {
      listsCount: listIds.length,
      savedMovies,
    };
  },
};
