import { Movie, WatchProvider } from '../types';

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

export interface MoviePage {
  movies: Movie[];
  page: number;
  totalPages: number;
  totalResults: number;
}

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

  /** Returns the 4-digit release year or null when the date is missing/malformed. */
  static releaseYear(releaseDate: string): number | null {
    const match = /^(\d{4})/.exec(releaseDate ?? '');
    return match ? Number(match[1]) : null;
  }
}
