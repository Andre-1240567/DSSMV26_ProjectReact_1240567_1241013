import { Movie } from '../types';
import { MoviePage } from './TmdbMapper';

/** Prefetch the next Discover page when fewer unseen movies than this remain (US6 AC06). */
export const PREFETCH_THRESHOLD = 5;

/**
 * Pure TypeScript cache of TMDB Discover results for Shake to Suggest (US6 AC06).
 * Hands out random movies without repeating any until the cache is reset.
 */
export class MovieSuggestionPool {
  private movies: Movie[] = [];
  private readonly seenIds = new Set<number>();
  private lastPage = 0;
  private totalPages = 1;

  /** Adds a Discover page, ignoring movies already in the pool. */
  addPage(page: MoviePage): void {
    const known = new Set(this.movies.map((movie) => movie.id));
    this.movies.push(...page.movies.filter((movie) => !known.has(movie.id)));
    this.lastPage = Math.max(this.lastPage, page.page);
    this.totalPages = page.totalPages;
  }

  get remainingUnseen(): number {
    return this.movies.filter((movie) => !this.seenIds.has(movie.id)).length;
  }

  /** Next page to fetch, or null when TMDB has no more pages. */
  get nextPage(): number | null {
    return this.lastPage < this.totalPages ? this.lastPage + 1 : null;
  }

  get needsPrefetch(): boolean {
    return this.remainingUnseen < PREFETCH_THRESHOLD && this.nextPage !== null;
  }

  /** Picks a random unseen movie and marks it as seen. Null when none is left. */
  pickRandom(random: () => number = Math.random): Movie | null {
    const unseen = this.movies.filter((movie) => !this.seenIds.has(movie.id));
    if (unseen.length === 0) {
      return null;
    }
    const movie = unseen[Math.min(Math.floor(random() * unseen.length), unseen.length - 1)];
    this.seenIds.add(movie.id);
    return movie;
  }

  /** Clears everything, e.g. when the discovery filters in the preferences change. */
  reset(): void {
    this.movies = [];
    this.seenIds.clear();
    this.lastPage = 0;
    this.totalPages = 1;
  }
}
