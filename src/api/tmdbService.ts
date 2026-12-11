import AsyncStorage from '@react-native-async-storage/async-storage';
import { Config } from '../constants/config';
import { toTmdbRatingValue } from '../models/SavedMovieModel';
import {
  MoviePage,
  TmdbMapper,
  TmdbMovieDto,
  TmdbPagedResponseDto,
  TmdbVideosResponseDto,
  TmdbWatchProvidersResponseDto,
} from '../models/TmdbMapper';
import { RegionOption } from '../constants/preferences';
import { toRegionOptions, TmdbRegionsResponseDto } from '../models/RegionOptions';
import { Movie, UserPreferences, WatchProvider } from '../types';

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

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

interface TmdbGuestSessionDto {
  success?: boolean;
  guest_session_id?: string;
}

interface TmdbRatingResponseDto {
  success?: boolean;
  status_code?: number;
  status_message?: string;
}

async function request<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  options: RequestOptions | AbortSignal = {}
): Promise<T> {
  if (!API_KEY) {
    throw new TmdbError('Chave da API TMDB em falta. Configure EXPO_PUBLIC_TMDB_API_KEY no ficheiro .env.');
  }

  const resolvedOptions: RequestOptions =
    options instanceof AbortSignal ? { signal: options } : options;

  const query = new URLSearchParams({ api_key: API_KEY, language: LANGUAGE });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      query.set(key, String(value));
    }
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  const method = resolvedOptions.method ?? 'GET';
  let serializedBody: string | undefined;

  if (resolvedOptions.body !== undefined) {
    headers['Content-Type'] = 'application/json;charset=utf-8';
    serializedBody = JSON.stringify(resolvedOptions.body);
  }

  let response: Response;
  try {
    response = await fetch(`${Config.api.tmdbBaseUrl}${path}?${query.toString()}`, {
      method,
      headers,
      body: serializedBody,
      signal: resolvedOptions.signal,
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new TmdbError('Sem ligação à Internet ou o TMDB não está acessível.');
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new TmdbError('Sessão ou chave da API TMDB inválida.', 401);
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

async function getOrCreateGuestSessionId(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    try {
      const cached = await AsyncStorage.getItem(Config.storageKeys.tmdbGuestSession);
      if (cached && cached.trim().length > 0) {
        return cached.trim();
      }
    } catch {
      // Proceed to create a fresh guest session if AsyncStorage read fails
    }
  }

  const dto = await request<TmdbGuestSessionDto>('/authentication/guest_session/new');
  if (!dto.success || !dto.guest_session_id) {
    throw new TmdbError('Não foi possível iniciar sessão de convidado no TMDB.');
  }

  try {
    await AsyncStorage.setItem(Config.storageKeys.tmdbGuestSession, dto.guest_session_id);
  } catch {
    // Non-fatal: session ID still works in memory for this call
  }

  return dto.guest_session_id;
}

/**
 * Asynchronous REST client for The Movie Database API v3 (US3, US4, US10).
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

  /** Discovers popular movies filtered by the user's preferences (US4/US8). */
  async discoverMovies(
    preferences: UserPreferences,
    page = 1,
    signal?: AbortSignal
  ): Promise<MoviePage> {
    const dto = await request<TmdbPagedResponseDto<TmdbMovieDto>>(
      '/discover/movie',
      TmdbMapper.buildDiscoverParams(preferences, page),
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

  /** Countries with streaming data on TMDB, with Portuguese names (US8 region picker). */
  async getWatchRegions(signal?: AbortSignal): Promise<RegionOption[]> {
    const dto = await request<TmdbRegionsResponseDto>('/watch/providers/regions', {}, signal);
    return toRegionOptions(dto);
  },

  async getWatchProviders(movieId: number, region: string, signal?: AbortSignal): Promise<WatchProvider[]> {
    const dto = await request<TmdbWatchProvidersResponseDto>(`/movie/${movieId}/watch/providers`, {}, signal);
    return TmdbMapper.toWatchProviders(dto, region);
  },

  /**
   * Submits a [1.0, 5.0] star rating to TMDB via POST /3/movie/{id}/rating (US3 AC06).
   * Automatically creates and caches a TMDB guest session, retrying once if expired.
   */
  async submitGuestRating(tmdbId: number, stars: number): Promise<void> {
    if (tmdbId <= 0) return;
    const tmdbScore = toTmdbRatingValue(stars);

    const postWithSession = async (sessionId: string) =>
      request<TmdbRatingResponseDto>(
        `/movie/${tmdbId}/rating`,
        { guest_session_id: sessionId },
        { method: 'POST', body: { value: tmdbScore } }
      );

    let sessionId = await getOrCreateGuestSessionId(false);
    try {
      const response = await postWithSession(sessionId);
      if (response.status_code === 3) {
        sessionId = await getOrCreateGuestSessionId(true);
        await postWithSession(sessionId);
      }
    } catch (err) {
      if (err instanceof TmdbError && err.status === 401) {
        sessionId = await getOrCreateGuestSessionId(true);
        await postWithSession(sessionId);
        return;
      }
      throw err;
    }
  },

  /**
   * Deletes a movie rating from TMDB via DELETE /3/movie/{id}/rating (US3 AC06).
   */
  async deleteGuestRating(tmdbId: number): Promise<void> {
    if (tmdbId <= 0) return;
    let sessionId: string | null = null;
    try {
      sessionId = await AsyncStorage.getItem(Config.storageKeys.tmdbGuestSession);
    } catch {
      return;
    }
    if (!sessionId || sessionId.trim().length === 0) return;

    await request<TmdbRatingResponseDto>(
      `/movie/${tmdbId}/rating`,
      { guest_session_id: sessionId.trim() },
      { method: 'DELETE' }
    );
  },
};
