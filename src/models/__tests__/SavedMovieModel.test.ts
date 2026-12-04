import { InvalidDataError, InvalidRatingError } from '../errors';
import {
  createRatingEntity,
  createSavedMovieEntity,
  toTmdbRatingValue,
} from '../SavedMovieModel';
import { WatchStatus } from '../../types';

describe('SavedMovieModel (Pure TypeScript Domain)', () => {
  it('creates a valid SavedMovie entity from TMDB data', () => {
    const movie = createSavedMovieEntity({
      tmdbId: 157336,
      title: '  Interstellar  ',
      releaseYear: 2014,
      overview: '  Space exploration  ',
      posterPath: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
      status: WatchStatus.FAVORITE,
    });

    expect(movie.internalId).toBe('tmdb_157336');
    expect(movie.tmdbId).toBe(157336);
    expect(movie.title).toBe('Interstellar');
    expect(movie.overview).toBe('Space exploration');
    expect(movie.status).toBe(WatchStatus.FAVORITE);
  });

  it('defaults to PLAN_TO_WATCH and generates an id for manual entries without tmdbId', () => {
    const movie = createSavedMovieEntity({ title: 'Filme Manual' });
    expect(movie.tmdbId).toBe(0);
    expect(movie.internalId.length).toBeGreaterThan(0);
    expect(movie.status).toBe(WatchStatus.PLAN_TO_WATCH);
    expect(movie.posterPath).toBeNull();
  });

  it('throws InvalidDataError when movie title is empty', () => {
    expect(() => createSavedMovieEntity({ title: '   ' })).toThrow(InvalidDataError);
  });

  it('creates Rating within [1.0, 5.0] and rejects out-of-range scores', () => {
    const rating = createRatingEntity(4.5, '  Obra-prima!  ', 'r_1');
    expect(rating.ratingId).toBe('r_1');
    expect(rating.score).toBe(4.5);
    expect(rating.comment).toBe('Obra-prima!');

    expect(() => createRatingEntity(0.5, 'Baixo')).toThrow(InvalidRatingError);
    expect(() => createRatingEntity(5.5, 'Alto')).toThrow(InvalidRatingError);
  });

  it('converts 1..5 stars to TMDB 2..10 scale', () => {
    expect(toTmdbRatingValue(1.0)).toBe(2.0);
    expect(toTmdbRatingValue(3.5)).toBe(7.0);
    expect(toTmdbRatingValue(5.0)).toBe(10.0);
    expect(() => toTmdbRatingValue(0)).toThrow(InvalidRatingError);
  });
});
