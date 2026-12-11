import { useCallback, useEffect, useRef, useState } from 'react';
import { TmdbService } from '../api/tmdbService';
import { usePreferences } from '../contexts/PreferencesContext';
import { MovieSuggestionPool } from '../models/MovieSuggestionPool';
import { Movie } from '../types';
import { useShakeDetector } from './useShakeDetector';

export type SuggestionStatus = 'loading' | 'ready' | 'empty' | 'error';

/**
 * Shake to Suggest controller (US6). Preloads a TMDB Discover page filtered by the
 * preferences, picks unseen movies at random and prefetches the next page when
 * fewer than 5 remain. The cache is rebuilt when the discovery filters change (US8 AC04).
 */
export function useShakeToSuggest() {
  const { preferences, discoveryFiltersRevision } = usePreferences();
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const poolRef = useRef(new MovieSuggestionPool());
  const loadingRef = useRef<Promise<void> | null>(null);
  /** Bumped on every reset so a page requested with old filters is discarded. */
  const generationRef = useRef(0);

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [suggestion, setSuggestion] = useState<Movie | null>(null);
  const [status, setStatus] = useState<SuggestionStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  const fetchNextPage = useCallback((): Promise<void> => {
    if (loadingRef.current) return loadingRef.current;
    const pool = poolRef.current;
    const page = pool.nextPage;
    if (page === null) return Promise.resolve();

    const generation = generationRef.current;
    const request = TmdbService.discoverMovies(preferencesRef.current, page)
      .then((result) => {
        if (generation === generationRef.current) pool.addPage(result);
      })
      .finally(() => {
        if (loadingRef.current === request) loadingRef.current = null;
      });
    loadingRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    generationRef.current += 1;
    poolRef.current.reset();
    loadingRef.current = null;
    fetchNextPage().catch(() => undefined);
  }, [discoveryFiltersRevision, fetchNextPage]);

  const suggest = useCallback(async () => {
    setIsModalVisible(true);
    setSuggestion(null);
    setError(null);
    setStatus('loading');

    try {
      const pool = poolRef.current;
      let movie = pool.pickRandom();
      if (!movie) {
        await fetchNextPage();
        movie = pool.pickRandom();
      }
      if (!movie) {
        setStatus('empty');
        return;
      }
      setSuggestion(movie);
      setStatus('ready');
      if (pool.needsPrefetch) fetchNextPage().catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível obter uma sugestão.');
      setStatus('error');
    }
  }, [fetchNextPage]);

  const close = useCallback(() => setIsModalVisible(false), []);

  useShakeDetector({
    threshold: preferences.shakeThreshold,
    enabled: !isModalVisible,
    onShake: () => void suggest(),
  });

  return { isModalVisible, suggestion, status, error, suggest, close };
}
