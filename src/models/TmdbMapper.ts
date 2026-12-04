import { Movie, UserPreferences, WatchProvider } from '../types';

/**
 * Raw TMDB REST DTOs (subset of fields used by CineTrackReact) and pure mapping
 * functions to domain models (US4). No network or React Native dependencies.
 */

export interface TmdbMovieDto {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string | null;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string | null;
  vote_average?: number | null;
  vote_count?: number | null;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  runtime?: number | null;
}

export interface TmdbPagedResponseDto<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbProviderDto {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface TmdbRegionProvidersDto {
  link?: string;
  flatrate?: TmdbProviderDto[];
  rent?: TmdbProviderDto[];
  buy?: TmdbProviderDto[];
}

export interface TmdbWatchProvidersResponseDto {
  id: number;
  results: Record<string, TmdbRegionProvidersDto | undefined>;
}

export interface TmdbVideoDto {
  key: string;
  site: string;
  type: string;
  official?: boolean;
  iso_639_1?: string | null;
  published_at?: string;
  name?: string;
}

export interface TmdbVideosResponseDto {
  id: number;
  results: TmdbVideoDto[];
}

export interface MoviePage {
  movies: Movie[];
  page: number;
  totalPages: number;
  totalResults: number;
}

/** Video types accepted as a trailer, best first. Clips, featurettes, etc. are ignored. */
const TRAILER_TYPES = ['Trailer', 'Teaser'];
/** Preferred audio/subtitle languages, best first (pt-PT app). */
const TRAILER_LANGUAGES = ['pt', 'en'];

const ACCESS_TYPES: ReadonlyArray<WatchProvider['accessType']> = ['flatrate', 'rent', 'buy'];

export class TmdbMapper {
  static toMovie(dto: TmdbMovieDto): Movie {
    return {
      id: dto.id,
      title: dto.title?.trim() || dto.original_title?.trim() || 'Sem título',
      originalTitle: dto.original_title ?? undefined,
      overview: dto.overview?.trim() ?? '',
      posterPath: dto.poster_path || null,
      backdropPath: dto.backdrop_path || null,
      releaseDate: dto.release_date ?? '',
      voteAverage: dto.vote_average ?? 0,
      voteCount: dto.vote_count ?? 0,
      genreIds: dto.genre_ids,
      genres: dto.genres?.map((genre) => genre.name),
      runtime: dto.runtime ?? undefined,
    };
  }

  static toMoviePage(dto: TmdbPagedResponseDto<TmdbMovieDto>): MoviePage {
    return {
      movies: (dto.results ?? []).map((movie) => this.toMovie(movie)),
      page: dto.page,
      totalPages: dto.total_pages,
      totalResults: dto.total_results,
    };
  }

  /**
   * Flattens the providers of one region into WatchProvider[], ordered by access type
   * (subscription, rent, buy) and TMDB display priority. Missing region yields [].
   */
  static toWatchProviders(dto: TmdbWatchProvidersResponseDto, region: string): WatchProvider[] {
    const regionProviders = dto.results?.[region.toUpperCase()];
    if (!regionProviders) {
      return [];
    }

    return ACCESS_TYPES.flatMap((accessType) =>
      [...(regionProviders[accessType] ?? [])]
        .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
        .map((provider) => ({
          providerId: provider.provider_id,
          name: provider.provider_name,
          logoPath: provider.logo_path ?? '',
          accessType,
        }))
    );
  }

  /**
   * Picks the YouTube key of the best trailer (US10 AC02): YouTube only, Trailer before Teaser,
   * official before unofficial, Portuguese before English, then the most recently published.
   * Returns null when there is no suitable video.
   */
  static selectOfficialTrailerKey(videos: TmdbVideoDto[] | null | undefined): string | null {
    const rank = (video: TmdbVideoDto): number[] => {
      const languageIndex = TRAILER_LANGUAGES.indexOf(video.iso_639_1 ?? '');
      return [
        TRAILER_TYPES.indexOf(video.type),
        video.official === true ? 0 : 1,
        languageIndex === -1 ? TRAILER_LANGUAGES.length : languageIndex,
        -(Date.parse(video.published_at ?? '') || 0),
      ];
    };
    const compare = (a: number[], b: number[]) => {
      for (let i = 0; i < a.length; i += 1) {
        if (a[i] !== b[i]) return a[i] - b[i];
      }
      return 0;
    };

    const candidates = (videos ?? []).filter(
      (video) => video.site === 'YouTube' && TRAILER_TYPES.includes(video.type) && video.key?.trim()
    );
    if (candidates.length === 0) {
      return null;
    }
    return candidates.reduce((best, video) => (compare(rank(video), rank(best)) < 0 ? video : best)).key.trim();
  }

  /** Returns the 4-digit release year or null when the date is missing/malformed. */
  static releaseYear(releaseDate: string): number | null {
    const match = /^(\d{4})/.exec(releaseDate ?? '');
    return match ? Number(match[1]) : null;
  }

  /**
   * Builds TMDB /discover/movie query parameters from local UserPreferences (US4/US8).
   */
  static buildDiscoverParams(
    preferences: UserPreferences,
    page = 1
  ): Record<string, string | number | undefined> {
    const params: Record<string, string | number | undefined> = {
      page,
      include_adult: 'false',
      sort_by: 'popularity.desc',
      'vote_count.gte': 100,
    };

    if (preferences.minRating > 0) {
      params['vote_average.gte'] = preferences.minRating;
    }

    if (preferences.minReleaseYear > 0) {
      params['primary_release_date.gte'] = `${preferences.minReleaseYear}-01-01`;
    }

    if (preferences.streamingProviders.length > 0) {
      params.with_watch_providers = preferences.streamingProviders.join('|');
      params.watch_region = preferences.defaultRegion.toUpperCase();
    }

    return params;
  }
}
