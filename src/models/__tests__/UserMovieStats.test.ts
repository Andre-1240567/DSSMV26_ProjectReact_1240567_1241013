import { UserMovieStats } from '../UserMovieStats';
import { SavedMovie, WatchStatus } from '../../types';

function makeMovie(overrides: Partial<SavedMovie>): SavedMovie {
  return {
    internalId: 'm1',
    tmdbId: 100,
    title: 'Sample Movie',
    posterPath: null,
    releaseYear: 2024,
    overview: 'Overview',
    status: WatchStatus.PLAN_TO_WATCH,
    addedAt: '2026-12-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('UserMovieStats (Pure TypeScript Domain)', () => {
  it('returns zeroed summary and N/A average for empty collections', () => {
    expect(UserMovieStats.calculate([])).toEqual({
      totalMovies: 0,
      uniqueMoviesCount: 0,
      favoritesCount: 0,
      watchedCount: 0,
      planToWatchCount: 0,
      watchingCount: 0,
      totalRatedCount: 0,
      averageRating: 0,
      formattedAverageRating: 'N/A',
    });
  });

  it('computes counts by WatchStatus, unique tmdbIds, and average rating accurately', () => {
    const movies: SavedMovie[] = [
      makeMovie({
        internalId: '1',
        tmdbId: 157336,
        status: WatchStatus.FAVORITE,
        rating: { ratingId: 'r1', score: 5.0, comment: 'Excelente', createdAt: '' },
      }),
      makeMovie({
        internalId: '2',
        tmdbId: 157336, // Duplicate across another list
        status: WatchStatus.WATCHED,
        rating: { ratingId: 'r2', score: 4.0, comment: '', createdAt: '' },
      }),
      makeMovie({
        internalId: '3',
        tmdbId: 27205,
        status: WatchStatus.PLAN_TO_WATCH,
      }),
      makeMovie({
        internalId: '4',
        tmdbId: 603,
        status: WatchStatus.WATCHING,
      }),
    ];

    const summary = UserMovieStats.calculate(movies);
    expect(summary.totalMovies).toBe(4);
    expect(summary.uniqueMoviesCount).toBe(3);
    expect(summary.favoritesCount).toBe(1);
    expect(summary.watchedCount).toBe(1);
    expect(summary.planToWatchCount).toBe(1);
    expect(summary.watchingCount).toBe(1);
    expect(summary.totalRatedCount).toBe(2);
    expect(summary.averageRating).toBeCloseTo(4.5);
    expect(summary.formattedAverageRating).toBe('4.5 ★');
  });
});
