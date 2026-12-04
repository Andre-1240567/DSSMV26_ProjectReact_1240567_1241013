import { SavedMovieFilterSorter } from '../SavedMovieFilterSorter';
import { SavedMovie, SavedMovieSortOption, WatchStatus } from '../../types';

function makeSavedMovie(overrides: Partial<SavedMovie>): SavedMovie {
  return {
    internalId: 'm1',
    tmdbId: 1,
    title: 'Sample',
    posterPath: null,
    releaseYear: 2020,
    overview: '',
    status: WatchStatus.PLAN_TO_WATCH,
    addedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

const sampleMovies: SavedMovie[] = [
  makeSavedMovie({
    internalId: '1',
    title: 'Inception',
    releaseYear: 2010,
    status: WatchStatus.WATCHED,
    addedAt: '2026-12-01T10:00:00.000Z',
    rating: { ratingId: 'r1', score: 4.5, comment: '', createdAt: '' },
  }),
  makeSavedMovie({
    internalId: '2',
    title: 'Avatar',
    releaseYear: 2009,
    status: WatchStatus.PLAN_TO_WATCH,
    addedAt: '2026-12-03T10:00:00.000Z',
  }),
  makeSavedMovie({
    internalId: '3',
    title: 'Dune',
    releaseYear: 2021,
    status: WatchStatus.FAVORITE,
    addedAt: '2026-12-02T10:00:00.000Z',
    rating: { ratingId: 'r3', score: 5.0, comment: 'Épico', createdAt: '' },
  }),
  makeSavedMovie({
    internalId: '4',
    title: 'Batman',
    releaseYear: 2022,
    status: WatchStatus.FAVORITE,
    addedAt: '2026-12-04T10:00:00.000Z',
    rating: { ratingId: 'r4', score: 4.5, comment: '', createdAt: '' },
  }),
];

describe('SavedMovieFilterSorter (US9 - Pure TypeScript)', () => {
  it('handles empty or null inputs safely', () => {
    expect(SavedMovieFilterSorter.filter([], WatchStatus.FAVORITE, 'dune')).toEqual([]);
    expect(SavedMovieFilterSorter.sort(null, SavedMovieSortOption.TITLE_ASC)).toEqual([]);
    expect(
      SavedMovieFilterSorter.filterAndSort(undefined, null, '', SavedMovieSortOption.TITLE_ASC)
    ).toEqual([]);
  });

  it('filters by WatchStatus and case-insensitive title query without mutating source', () => {
    const snapshot = [...sampleMovies];
    const filtered = SavedMovieFilterSorter.filter(sampleMovies, WatchStatus.FAVORITE, '  du ');

    expect(filtered.map((m) => m.title)).toEqual(['Dune']);
    expect(sampleMovies).toEqual(snapshot);
  });

  it('sorts alphabetically ascending and descending', () => {
    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.TITLE_ASC).map((m) => m.title)
    ).toEqual(['Avatar', 'Batman', 'Dune', 'Inception']);

    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.TITLE_DESC).map((m) => m.title)
    ).toEqual(['Inception', 'Dune', 'Batman', 'Avatar']);
  });

  it('sorts by rating keeping unrated movies last and breaking ties by title', () => {
    // Inception (4.5) and Batman (4.5) tie -> Batman before Inception alphabetically; Avatar (unrated) last
    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.RATING_DESC).map((m) => m.title)
    ).toEqual(['Dune', 'Batman', 'Inception', 'Avatar']);

    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.RATING_ASC).map((m) => m.title)
    ).toEqual(['Batman', 'Inception', 'Dune', 'Avatar']);
  });

  it('sorts by release year and added date', () => {
    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.YEAR_DESC).map((m) => m.title)
    ).toEqual(['Batman', 'Dune', 'Inception', 'Avatar']);

    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.YEAR_ASC).map((m) => m.title)
    ).toEqual(['Avatar', 'Inception', 'Dune', 'Batman']);

    expect(
      SavedMovieFilterSorter.sort(sampleMovies, SavedMovieSortOption.DATE_ADDED_DESC).map((m) => m.title)
    ).toEqual(['Batman', 'Avatar', 'Dune', 'Inception']);
  });

  it('combines filterAndSort across status, query and sort option', () => {
    const result = SavedMovieFilterSorter.filterAndSort(
      sampleMovies,
      WatchStatus.FAVORITE,
      '',
      SavedMovieSortOption.YEAR_ASC
    );
    expect(result.map((m) => m.title)).toEqual(['Dune', 'Batman']);
  });
});
