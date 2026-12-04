import { Rating, SavedMovie, WatchStatus } from '../types';
import { DomainValidator } from './DomainValidator';
import { InvalidDataError } from './errors';

export const WATCH_STATUS_LABELS: Record<WatchStatus, string> = {
  [WatchStatus.PLAN_TO_WATCH]: 'Por Ver',
  [WatchStatus.WATCHING]: 'A Ver',
  [WatchStatus.WATCHED]: 'Visto',
  [WatchStatus.FAVORITE]: 'Favorito',
};

export const ALL_WATCH_STATUSES: WatchStatus[] = [
  WatchStatus.PLAN_TO_WATCH,
  WatchStatus.WATCHING,
  WatchStatus.WATCHED,
  WatchStatus.FAVORITE,
];

function generateMovieInternalId(tmdbId: number): string {
  if (tmdbId > 0) {
    return `tmdb_${tmdbId}`;
  }
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `movie_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface CreateSavedMovieInput {
  internalId?: string;
  tmdbId?: number;
  title: string;
  posterPath?: string | null;
  releaseYear?: number;
  overview?: string;
  status?: WatchStatus;
  rating?: Rating;
}

/**
 * Pure TypeScript factory for SavedMovie domain entities (US3 - Model Layer).
 */
export function createSavedMovieEntity(input: CreateSavedMovieInput): SavedMovie {
  const title = input.title?.trim() ?? '';
  if (title.length === 0) {
    throw new InvalidDataError('O título do filme não pode estar vazio.');
  }

  const tmdbId =
    typeof input.tmdbId === 'number' && Number.isFinite(input.tmdbId) && input.tmdbId > 0
      ? Math.trunc(input.tmdbId)
      : 0;

  const releaseYear =
    typeof input.releaseYear === 'number' && Number.isFinite(input.releaseYear) && input.releaseYear > 0
      ? Math.trunc(input.releaseYear)
      : 0;

  return {
    internalId: input.internalId?.trim() || generateMovieInternalId(tmdbId),
    tmdbId,
    title,
    posterPath: input.posterPath?.trim() ? input.posterPath.trim() : null,
    releaseYear,
    overview: input.overview?.trim() ?? '',
    status: input.status ?? WatchStatus.PLAN_TO_WATCH,
    rating: input.rating,
    addedAt: new Date().toISOString(),
  };
}

/**
 * Pure TypeScript factory for Rating domain entities (US3 - Model Layer).
 * Enforces score strictly inside [1.0, 5.0].
 */
export function createRatingEntity(
  score: number,
  comment = '',
  ratingId?: string
): Rating {
  const validScore = DomainValidator.validateRatingScore(score);
  const resolvedId =
    ratingId?.trim() ||
    (typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `rating_${Date.now()}`);

  return {
    ratingId: resolvedId,
    score: validScore,
    comment: comment?.trim() ?? '',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Maps local [1.0, 5.0] star ratings to TMDB's [0.5, 10.0] scale.
 */
export function toTmdbRatingValue(stars: number): number {
  const validStars = DomainValidator.validateRatingScore(stars);
  return Math.min(10.0, Math.max(0.5, Number((validStars * 2.0).toFixed(1))));
}
