import { UserPreferences } from '../types';

/**
 * Pure TypeScript rules for local user preferences (US8).
 * No React Native / AsyncStorage dependencies so it can be unit-tested in isolation.
 */

export const DEFAULT_PREFERENCES: Readonly<UserPreferences> = Object.freeze({
  cinemaRadiusKm: 10,
  defaultRegion: 'PT',
  minRating: 7.0,
  minReleaseYear: 0,
  streamingProviders: [],
  shakeThreshold: 3.2,
  darkTheme: true,
});

export type ShakeSensitivity = 'HIGH' | 'NORMAL' | 'LOW';

/** Accelerometer thresholds in g: a lower threshold means a more sensitive detector. */
export const SHAKE_SENSITIVITY_THRESHOLDS: Readonly<Record<ShakeSensitivity, number>> = Object.freeze({
  HIGH: 2.7,
  NORMAL: 3.2,
  LOW: 3.8,
});

export const FIRST_FILM_YEAR = 1888;
export const MIN_CINEMA_RADIUS_KM = 1;
export const MAX_CINEMA_RADIUS_KM = 100;
export const MIN_TMDB_RATING = 0;
export const MAX_TMDB_RATING = 10;

/** Fields that affect the TMDB Discover cache used by Shake to Suggest (US6). */
const DISCOVERY_FILTER_FIELDS: ReadonlyArray<keyof UserPreferences> = [
  'defaultRegion',
  'minRating',
  'minReleaseYear',
  'streamingProviders',
];

export class UserPreferencesModel {
  static defaults(): UserPreferences {
    return { ...DEFAULT_PREFERENCES, streamingProviders: [] };
  }

  /**
   * Merges a persisted (possibly partial or outdated) JSON object over the defaults,
   * ignoring fields with an unexpected type. Does not validate value ranges.
   */
  static mergeWithDefaults(raw: unknown): UserPreferences {
    const merged = this.defaults();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return merged;
    }

    const source = raw as Record<string, unknown>;
    const numericFields = ['cinemaRadiusKm', 'minRating', 'minReleaseYear', 'shakeThreshold'] as const;
    for (const field of numericFields) {
      const value = source[field];
      if (typeof value === 'number' && Number.isFinite(value)) {
        merged[field] = value;
      }
    }

    if (typeof source.defaultRegion === 'string') {
      merged.defaultRegion = source.defaultRegion;
    }
    if (typeof source.darkTheme === 'boolean') {
      merged.darkTheme = source.darkTheme;
    }
    if (Array.isArray(source.streamingProviders)) {
      merged.streamingProviders = source.streamingProviders.filter(
        (id): id is string => typeof id === 'string'
      );
    }

    return merged;
  }

  static sensitivityFromThreshold(threshold: number): ShakeSensitivity {
    const entries = Object.entries(SHAKE_SENSITIVITY_THRESHOLDS) as [ShakeSensitivity, number][];
    return entries.reduce((closest, current) =>
      Math.abs(current[1] - threshold) < Math.abs(closest[1] - threshold) ? current : closest
    )[0];
  }

  /** True when a change requires the Shake to Suggest cache to be invalidated (US8 AC04). */
  static haveDiscoveryFiltersChanged(previous: UserPreferences, next: UserPreferences): boolean {
    return DISCOVERY_FILTER_FIELDS.some((field) => {
      const a = previous[field];
      const b = next[field];
      if (Array.isArray(a) && Array.isArray(b)) {
        return a.length !== b.length || [...a].sort().join(',') !== [...b].sort().join(',');
      }
      return a !== b;
    });
  }
}
