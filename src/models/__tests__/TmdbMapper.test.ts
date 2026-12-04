import { TmdbMapper, TmdbWatchProvidersResponseDto } from '../TmdbMapper';

// Fixtures trimmed from real TMDB v3 responses (search "dune", movie 438631 providers).
const searchResponse = {
  page: 1,
  total_pages: 58,
  total_results: 1160,
  results: [
    {
      adult: false,
      backdrop_path: '/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg',
      genre_ids: [878, 12],
      id: 438631,
      original_language: 'en',
      original_title: 'Dune',
      overview: '  Paul Atreides, um jovem brilhante...  ',
      popularity: 120.5,
      poster_path: '/xEAtrLmuL5mZQXyiyoNZfV4W9Ab.jpg',
      release_date: '2021-09-15',
      title: 'Dune - Duna',
      video: false,
      vote_average: 7.8,
      vote_count: 13000,
    },
    {
      id: 99999,
      original_title: 'Untitled Project',
      title: '',
      overview: null,
      poster_path: null,
      backdrop_path: null,
      release_date: '',
      vote_average: 0,
      vote_count: 0,
      genre_ids: [],
    },
  ],
};

const providersResponse: TmdbWatchProvidersResponseDto = {
  id: 438631,
  results: {
    PT: {
      link: 'https://www.themoviedb.org/movie/438631/watch?locale=PT',
      rent: [
        { provider_id: 35, provider_name: 'Rakuten TV', logo_path: '/rakuten.jpg', display_priority: 10 },
        { provider_id: 2, provider_name: 'Apple TV Store', logo_path: '/apple.jpg', display_priority: 7 },
      ],
      flatrate: [
        { provider_id: 1899, provider_name: 'HBO Max', logo_path: '/max.jpg', display_priority: 33 },
        { provider_id: 119, provider_name: 'Amazon Prime Video', logo_path: '/prime.jpg', display_priority: 2 },
      ],
      buy: [{ provider_id: 2, provider_name: 'Apple TV Store', logo_path: null, display_priority: 7 }],
    },
  },
};

describe('TmdbMapper (US4)', () => {
  it('maps a search page to domain movies', () => {
    const page = TmdbMapper.toMoviePage(searchResponse);
    expect(page).toMatchObject({ page: 1, totalPages: 58, totalResults: 1160 });
    expect(page.movies[0]).toEqual({
      id: 438631,
      title: 'Dune - Duna',
      originalTitle: 'Dune',
      overview: 'Paul Atreides, um jovem brilhante...',
      posterPath: '/xEAtrLmuL5mZQXyiyoNZfV4W9Ab.jpg',
      backdropPath: '/jYEW5xZkZk2WTrdbMGAPFuBqbDc.jpg',
      releaseDate: '2021-09-15',
      voteAverage: 7.8,
      voteCount: 13000,
      genreIds: [878, 12],
      genres: undefined,
      runtime: undefined,
    });
  });

  it('handles missing title, overview and poster defensively', () => {
    const movie = TmdbMapper.toMoviePage(searchResponse).movies[1];
    expect(movie.title).toBe('Untitled Project');
    expect(movie.overview).toBe('');
    expect(movie.posterPath).toBeNull();
    expect(TmdbMapper.toMovie({ id: 1 }).title).toBe('Sem título');
  });

  it('maps genre names and runtime from movie details', () => {
    const movie = TmdbMapper.toMovie({
      id: 438631,
      title: 'Dune - Duna',
      genres: [
        { id: 878, name: 'Ficção científica' },
        { id: 12, name: 'Aventura' },
      ],
      runtime: 155,
    });
    expect(movie.genres).toEqual(['Ficção científica', 'Aventura']);
    expect(movie.runtime).toBe(155);
  });

  it('flattens region providers ordered by access type and display priority', () => {
    const providers = TmdbMapper.toWatchProviders(providersResponse, 'pt');
    expect(providers.map((p) => [p.accessType, p.providerId])).toEqual([
      ['flatrate', 119],
      ['flatrate', 1899],
      ['rent', 2],
      ['rent', 35],
      ['buy', 2],
    ]);
    expect(providers[0]).toEqual({
      providerId: 119,
      name: 'Amazon Prime Video',
      logoPath: '/prime.jpg',
      accessType: 'flatrate',
    });
    expect(providers[4].logoPath).toBe('');
  });

  it('returns no providers when the region is not available', () => {
    expect(TmdbMapper.toWatchProviders(providersResponse, 'BR')).toEqual([]);
    expect(TmdbMapper.toWatchProviders({ id: 1, results: {} }, 'PT')).toEqual([]);
  });

  it('extracts the release year', () => {
    expect(TmdbMapper.releaseYear('2021-09-15')).toBe(2021);
    expect(TmdbMapper.releaseYear('')).toBeNull();
    expect(TmdbMapper.releaseYear('unknown')).toBeNull();
  });

  it('builds TMDB discover params from user preferences', () => {
    const withFilters = TmdbMapper.buildDiscoverParams(
      {
        cinemaRadiusKm: 10,
        defaultRegion: 'pt',
        minRating: 7.5,
        minReleaseYear: 2015,
        streamingProviders: ['8', '337'],
        shakeThreshold: 3.2,
        darkTheme: true,
      },
      2
    );

    expect(withFilters).toEqual({
      page: 2,
      include_adult: 'false',
      sort_by: 'popularity.desc',
      'vote_count.gte': 100,
      'vote_average.gte': 7.5,
      'primary_release_date.gte': '2015-01-01',
      with_watch_providers: '8|337',
      watch_region: 'PT',
    });

    const minimal = TmdbMapper.buildDiscoverParams(
      {
        cinemaRadiusKm: 10,
        defaultRegion: 'PT',
        minRating: 0,
        minReleaseYear: 0,
        streamingProviders: [],
        shakeThreshold: 3.2,
        darkTheme: true,
      },
      1
    );

    expect(minimal).toEqual({
      page: 1,
      include_adult: 'false',
      sort_by: 'popularity.desc',
      'vote_count.gte': 100,
    });
  });
});
