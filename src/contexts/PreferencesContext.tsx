import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PreferencesStorage } from '../api/preferencesStorage';
import { Colors, ThemeColors } from '../constants/theme';
import { DomainValidator } from '../models/DomainValidator';
import { UserPreferencesModel } from '../models/UserPreferencesModel';
import { UserPreferences } from '../types';

interface PreferencesContextValue {
  preferences: UserPreferences;
  /** False until the AsyncStorage read finishes; defaults are used meanwhile. */
  isLoaded: boolean;
  /**
   * Incremented whenever region, rating, year or provider filters change.
   * Consumers such as the Shake to Suggest cache (US6) depend on it to invalidate and refetch.
   */
  discoveryFiltersRevision: number;
  theme: ThemeColors;
  /** Validates, persists and applies preferences. Rejects with InvalidDataError on invalid input. */
  updatePreferences: (draft: UserPreferences) => Promise<void>;
  resetPreferences: () => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

/**
 * Global controller for local user preferences (US8 AC03).
 * Children render immediately with defaults so the UI is never blocked by storage I/O.
 */
export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(() => UserPreferencesModel.defaults());
  const [isLoaded, setIsLoaded] = useState(false);
  const [discoveryFiltersRevision, setDiscoveryFiltersRevision] = useState(0);
  const preferencesRef = useRef(preferences);

  const applyPreferences = useCallback((next: UserPreferences) => {
    if (UserPreferencesModel.haveDiscoveryFiltersChanged(preferencesRef.current, next)) {
      setDiscoveryFiltersRevision((revision) => revision + 1);
    }
    preferencesRef.current = next;
    setPreferences(next);
  }, []);

  useEffect(() => {
    let isMounted = true;
    void PreferencesStorage.loadPreferences().then((stored) => {
      if (!isMounted) return;
      applyPreferences(stored);
      setIsLoaded(true);
    });
    return () => {
      isMounted = false;
    };
  }, [applyPreferences]);

  const updatePreferences = useCallback(
    async (draft: UserPreferences) => {
      const validated = DomainValidator.validatePreferences(draft);
      await PreferencesStorage.savePreferences(validated);
      applyPreferences(validated);
    },
    [applyPreferences]
  );

  const resetPreferences = useCallback(async () => {
    await PreferencesStorage.clearPreferences();
    applyPreferences(UserPreferencesModel.defaults());
  }, [applyPreferences]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      isLoaded,
      discoveryFiltersRevision,
      theme: preferences.darkTheme ? Colors.dark : Colors.light,
      updatePreferences,
      resetPreferences,
    }),
    [preferences, isLoaded, discoveryFiltersRevision, updatePreferences, resetPreferences]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences deve ser utilizado dentro de um PreferencesProvider.');
  }
  return ctx;
}

/** Active color palette (Dark/Light) according to the user's preferences. */
export function useAppTheme(): ThemeColors {
  return usePreferences().theme;
}
