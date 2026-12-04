import { SavedMovie, SavedMovieSortOption, WatchStatus } from '../types';

export const SORT_OPTION_LABELS: Record<SavedMovieSortOption, string> = {
  [SavedMovieSortOption.DATE_ADDED_DESC]: 'Adicionados Recentemente',
  [SavedMovieSortOption.TITLE_ASC]: 'Título (A–Z)',
  [SavedMovieSortOption.TITLE_DESC]: 'Título (Z–A)',
  [SavedMovieSortOption.RATING_DESC]: 'Melhor Nota (★ 5.0–1.0)',
  [SavedMovieSortOption.RATING_ASC]: 'Pior Nota (★ 1.0–5.0)',
  [SavedMovieSortOption.YEAR_DESC]: 'Ano (Mais Recente)',
  [SavedMovieSortOption.YEAR_ASC]: 'Ano (Mais Antigo)',
};

export const ALL_SORT_OPTIONS: SavedMovieSortOption[] = [
  SavedMovieSortOption.DATE_ADDED_DESC,
  SavedMovieSortOption.TITLE_ASC,
  SavedMovieSortOption.TITLE_DESC,
  SavedMovieSortOption.RATING_DESC,
  SavedMovieSortOption.RATING_ASC,
  SavedMovieSortOption.YEAR_DESC,
  SavedMovieSortOption.YEAR_ASC,
];

function compareTitleAsc(a: SavedMovie, b: SavedMovie): number {
  return a.title.localeCompare(b.title, 'pt', { sensitivity: 'base' });
}

function compareByRating(a: SavedMovie, b: SavedMovie, descending: boolean): number {
  const scoreA = a.rating?.score;
  const scoreB = b.rating?.score;

  // Unrated movies always appear after rated movies regardless of ascending/descending direction
  if (scoreA === undefined && scoreB === undefined) return compareTitleAsc(a, b);
  if (scoreA === undefined) return 1;
  if (scoreB === undefined) return -1;

  if (scoreA !== scoreB) {
    return descending ? scoreB - scoreA : scoreA - scoreB;
  }
  return compareTitleAsc(a, b);
}

function compareByYear(a: SavedMovie, b: SavedMovie, descending: boolean): number {
  const yearA = a.releaseYear > 0 ? a.releaseYear : null;
  const yearB = b.releaseYear > 0 ? b.releaseYear : null;

  if (yearA === null && yearB === null) return compareTitleAsc(a, b);
  if (yearA === null) return 1;
  if (yearB === null) return -1;

  if (yearA !== yearB) {
    return descending ? yearB - yearA : yearA - yearB;
  }
  return compareTitleAsc(a, b);
}

function compareByAddedDateDesc(a: SavedMovie, b: SavedMovie): number {
  const timeA = Date.parse(a.addedAt) || 0;
  const timeB = Date.parse(b.addedAt) || 0;
  if (timeA !== timeB) {
    return timeB - timeA;
  }
  return compareTitleAsc(a, b);
}

/**
 * Pure TypeScript domain service for filtering and sorting collections of SavedMovie entities (US9).
 * Zero React Native or Firebase dependencies.
 */
export class SavedMovieFilterSorter {
  static filter(
    movies: readonly SavedMovie[] | null | undefined,
    statusFilter: WatchStatus | null,
    query: string
  ): SavedMovie[] {
    if (!movies || movies.length === 0) {
      return [];
    }

    const normalizedQuery = query?.trim().toLowerCase() ?? '';

    return movies.filter((movie) => {
      if (!movie) return false;
      if (statusFilter !== null && movie.status !== statusFilter) {
        return false;
      }
      if (normalizedQuery.length > 0 && !movie.title.toLowerCase().includes(normalizedQuery)) {
        return false;
      }
      return true;
    });
  }

  static sort(
    movies: readonly SavedMovie[] | null | undefined,
    option: SavedMovieSortOption = SavedMovieSortOption.DATE_ADDED_DESC
  ): SavedMovie[] {
    if (!movies || movies.length === 0) {
      return [];
    }

    const copy = [...movies];

    switch (option) {
      case SavedMovieSortOption.TITLE_ASC:
        return copy.sort(compareTitleAsc);
      case SavedMovieSortOption.TITLE_DESC:
        return copy.sort((a, b) => compareTitleAsc(b, a));
      case SavedMovieSortOption.RATING_DESC:
        return copy.sort((a, b) => compareByRating(a, b, true));
      case SavedMovieSortOption.RATING_ASC:
        return copy.sort((a, b) => compareByRating(a, b, false));
      case SavedMovieSortOption.YEAR_DESC:
        return copy.sort((a, b) => compareByYear(a, b, true));
      case SavedMovieSortOption.YEAR_ASC:
        return copy.sort((a, b) => compareByYear(a, b, false));
      case SavedMovieSortOption.DATE_ADDED_DESC:
      default:
        return copy.sort(compareByAddedDateDesc);
    }
  }

  static filterAndSort(
    movies: readonly SavedMovie[] | null | undefined,
    statusFilter: WatchStatus | null,
    query: string,
    sortOption: SavedMovieSortOption
  ): SavedMovie[] {
    const filtered = this.filter(movies, statusFilter, query);
    return this.sort(filtered, sortOption);
  }
}
