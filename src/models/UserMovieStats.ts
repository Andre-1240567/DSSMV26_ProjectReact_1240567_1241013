import { SavedMovie, WatchStatus } from '../types';

export interface UserMovieStatsSummary {
  totalMovies: number;
  uniqueMoviesCount: number;
  favoritesCount: number;
  watchedCount: number;
  planToWatchCount: number;
  watchingCount: number;
  totalRatedCount: number;
  averageRating: number;
  formattedAverageRating: string;
}

/**
 * Pure TypeScript domain utility for computing user movie library statistics (US7).
 */
export class UserMovieStats {
  static calculate(movies: SavedMovie[] | null | undefined): UserMovieStatsSummary {
    if (!movies || movies.length === 0) {
      return {
        totalMovies: 0,
        uniqueMoviesCount: 0,
        favoritesCount: 0,
        watchedCount: 0,
        planToWatchCount: 0,
        watchingCount: 0,
        totalRatedCount: 0,
        averageRating: 0,
        formattedAverageRating: 'N/A',
      };
    }

    let totalMovies = 0;
    let favoritesCount = 0;
    let watchedCount = 0;
    let planToWatchCount = 0;
    let watchingCount = 0;
    let totalRatedCount = 0;
    let ratingSum = 0;
    const uniqueTmdbIds = new Set<number>();

    for (const movie of movies) {
      if (!movie) continue;
      totalMovies++;

      if (movie.tmdbId > 0) {
        uniqueTmdbIds.add(movie.tmdbId);
      }

      switch (movie.status) {
        case WatchStatus.FAVORITE:
          favoritesCount++;
          break;
        case WatchStatus.WATCHED:
          watchedCount++;
          break;
        case WatchStatus.WATCHING:
          watchingCount++;
          break;
        case WatchStatus.PLAN_TO_WATCH:
          planToWatchCount++;
          break;
      }

      if (movie.rating && movie.rating.score > 0) {
        totalRatedCount++;
        ratingSum += movie.rating.score;
      }
    }

    const uniqueMoviesCount = uniqueTmdbIds.size > 0 ? uniqueTmdbIds.size : totalMovies;
    const averageRating = totalRatedCount > 0 ? ratingSum / totalRatedCount : 0;
    const formattedAverageRating =
      totalRatedCount > 0 && averageRating > 0 ? `${averageRating.toFixed(1)} ★` : 'N/A';

    return {
      totalMovies,
      uniqueMoviesCount,
      favoritesCount,
      watchedCount,
      planToWatchCount,
      watchingCount,
      totalRatedCount,
      averageRating,
      formattedAverageRating,
    };
  }
}
