import { MovieShareFormatter } from '../MovieShareFormatter';
import { Movie, SavedMovie, WatchStatus } from '../../types';

describe('MovieShareFormatter (US11 - Pure TypeScript)', () => {
  it('returns empty string for null, undefined or blank titles', () => {
    expect(MovieShareFormatter.formatSavedMovie(null)).toBe('');
    expect(MovieShareFormatter.formatMovie(undefined)).toBe('');
    expect(MovieShareFormatter.formatDetails({ title: '   ' })).toBe('');
  });

  it('formats a complete SavedMovie with rating, comment, status and TMDB link', () => {
    const saved: SavedMovie = {
      internalId: 'tmdb_157336',
      tmdbId: 157336,
      title: 'Interstellar',
      posterPath: '/poster.jpg',
      releaseYear: 2014,
      overview: 'Uma equipa de exploradores viaja através de um buraco de minhoca.',
      status: WatchStatus.FAVORITE,
      addedAt: '2026-12-01T10:00:00.000Z',
      rating: {
        ratingId: 'r1',
        score: 5.0,
        comment: 'Obra-prima absoluta!',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    };

    const output = MovieShareFormatter.formatSavedMovie(saved);
    expect(output).toContain('🎬 Interstellar (2014)');
    expect(output).toContain('⭐ Avaliação: 5.0 / 5.0 ★');
    expect(output).toContain('📝 Comentário: "Obra-prima absoluta!"');
    expect(output).toContain('📌 Estado: Favorito');
    expect(output).toContain('https://www.themoviedb.org/movie/157336');
    expect(output).toContain('Partilhado via CineTrack 🍿');
  });

  it('truncates overviews longer than 300 characters and omits missing optional fields', () => {
    const longOverview = 'A'.repeat(350);
    const movie: Movie = {
      id: 438631,
      title: 'Dune',
      overview: longOverview,
      posterPath: null,
      backdropPath: null,
      releaseDate: '2021-09-15',
      voteAverage: 7.8,
      voteCount: 1000,
    };

    const output = MovieShareFormatter.formatMovie(movie);
    expect(output).toContain('🎬 Dune (2021)');
    expect(output).not.toContain('⭐ Avaliação:');
    expect(output).toContain(`${'A'.repeat(300)}…`);
    expect(output).not.toContain('A'.repeat(301));
    expect(output).toContain('https://www.themoviedb.org/movie/438631');
  });

  it('formats an entire collection list cleanly', () => {
    const output = MovieShareFormatter.formatList('Favoritos Sci-Fi', [
      {
        internalId: '1',
        tmdbId: 603,
        title: 'The Matrix',
        posterPath: null,
        releaseYear: 1999,
        overview: '',
        status: WatchStatus.WATCHED,
        addedAt: '',
        rating: { ratingId: 'r1', score: 4.5, comment: '', createdAt: '' },
      },
    ]);

    expect(output).toContain('🎬 Favoritos Sci-Fi');
    expect(output).toContain('🍿 Total: 1 filme');
    expect(output).toContain('1. The Matrix (1999) - ⭐ 4.5/5.0 [Visto]');
  });
});
