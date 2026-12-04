import { Config } from '../constants/config';
import {
  MoviePage,
  TmdbMapper,
  TmdbMovieDto,
  TmdbPagedResponseDto,
  TmdbVideosResponseDto,
  TmdbWatchProvidersResponseDto,
} from '../models/TmdbMapper';
import { Movie, WatchProvider } from '../types';

const API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY ?? '';
const LANGUAGE = 'pt-PT';
const FALLBACK_LANGUAGE = 'en-US';

export type TmdbImageSize = 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'original';

export class TmdbError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'TmdbError';
    Object.setPrototypeOf(this, TmdbError.prototype);
  }
}

/** True when the request was cancelled through an AbortSignal (not a real failure). */
export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

async function request<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  signal?: AbortSignal
): Promise<T> {
  if (!API_KEY) {
    throw new TmdbError('Chave da API TMDB em falta. Configure EXPO_PUBLIC_TMDB_API_KEY no ficheiro .env.');
  }

  const query = new URLSearchParams({ api_key: API_KEY, language: LANGUAGE });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      query.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetch(`${Config.api.tmdbBaseUrl}${path}?${query.toString()}`, {
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new TmdbError('Sem ligação à Internet ou o TMDB não está acessível.');
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new TmdbError('Chave da API TMDB inválida.', 401);
    }
    if (response.status === 404) {
      throw new TmdbError('Filme não encontrado no TMDB.', 404);
    }
    if (response.status === 429) {
      throw new TmdbError('Demasiados pedidos ao TMDB. Tente novamente dentro de momentos.', 429);
    }
    throw new TmdbError(`Erro do TMDB (HTTP ${response.status}).`, response.status);
  }

  return (await response.json()) as T;
}

/**
 * Asynchronous REST client for The Movie Database API v3 (US4 AC01).
 */
export const TmdbService = {
  imageUrl(path: string | null | undefined, size: TmdbImageSize = 'w500'): string | null {
    return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
  },

  async searchMovies(query: string, page = 1, signal?: AbortSignal): Promise<MoviePage> {
    const dto = await request<TmdbPagedResponseDto<TmdbMovieDto>>(
      '/search/movie',
      { query: query.trim(), page, include_adult: 'false' },
      signal
    );
    return TmdbMapper.toMoviePage(dto);
  },

  /** Details in pt-PT; the synopsis falls back to en-US when no Portuguese translation exists. */
  async getMovieDetails(movieId: number, signal?: AbortSignal): Promise<Movie> {
    const movie = TmdbMapper.toMovie(await request<TmdbMovieDto>(`/movie/${movieId}`, {}, signal));
    if (movie.overview.length === 0) {
      try {
        const fallback = await request<TmdbMovieDto>(
          `/movie/${movieId}`,
          { language: FALLBACK_LANGUAGE },
          signal
        );
        movie.overview = fallback.overview?.trim() ?? '';
      } catch (err) {
        if (isAbortError(err)) throw err;
      }
    }
    return movie;
  },

  /**
   * YouTube key of the movie's official trailer, or null when none exists (US10 AC01/AC02).
   * Portuguese and English videos are both requested because many films have no pt trailer.
   */
  async getOfficialTrailerKey(movieId: number, signal?: AbortSignal): Promise<string | null> {
    const dto = await request<TmdbVideosResponseDto>(
      `/movie/${movieId}/videos`,
      { include_video_language: 'pt,en,null' },
      signal
    );
    return TmdbMapper.selectOfficialTrailerKey(dto.results);
  },

  async getWatchProviders(movieId: number, region: string, signal?: AbortSignal): Promise<WatchProvider[]> {
    const dto = await request<TmdbWatchProvidersResponseDto>(`/movie/${movieId}/watch/providers`, {}, signal);
    return TmdbMapper.toWatchProviders(dto, region);
  },
};
