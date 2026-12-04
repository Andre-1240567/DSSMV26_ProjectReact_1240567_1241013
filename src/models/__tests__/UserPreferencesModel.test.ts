import { DomainValidator } from '../DomainValidator';
import { InvalidDataError } from '../errors';
import { DEFAULT_PREFERENCES, UserPreferencesModel } from '../UserPreferencesModel';
import { UserPreferences } from '../../types';

function prefs(overrides: Partial<UserPreferences> = {}): UserPreferences {
  return { ...UserPreferencesModel.defaults(), ...overrides };
}

describe('UserPreferencesModel (US8)', () => {
  it('provides the documented defaults', () => {
    expect(UserPreferencesModel.defaults()).toEqual({
      cinemaRadiusKm: 10,
      defaultRegion: 'PT',
      minRating: 7.0,
      minReleaseYear: 0,
      streamingProviders: [],
      shakeThreshold: 3.2,
      darkTheme: true,
    });
  });

  it('returns independent copies of the defaults', () => {
    const a = UserPreferencesModel.defaults();
    a.streamingProviders.push('8');
    expect(UserPreferencesModel.defaults().streamingProviders).toEqual([]);
    expect(DEFAULT_PREFERENCES.streamingProviders).toEqual([]);
  });

  it('merges partial stored data over defaults and ignores wrongly typed fields', () => {
    const merged = UserPreferencesModel.mergeWithDefaults({
      cinemaRadiusKm: 25,
      defaultRegion: 'BR',
      minRating: '9',
      darkTheme: 'yes',
      streamingProviders: ['8', 337, '119'],
      unknownField: true,
    });
    expect(merged).toEqual(
      prefs({ cinemaRadiusKm: 25, defaultRegion: 'BR', streamingProviders: ['8', '119'] })
    );
  });

  it.each([null, undefined, 'text', 42, ['PT']])('falls back to defaults for %p', (raw) => {
    expect(UserPreferencesModel.mergeWithDefaults(raw)).toEqual(UserPreferencesModel.defaults());
  });

  it('maps thresholds to the nearest sensitivity level', () => {
    expect(UserPreferencesModel.sensitivityFromThreshold(2.7)).toBe('HIGH');
    expect(UserPreferencesModel.sensitivityFromThreshold(3.2)).toBe('NORMAL');
    expect(UserPreferencesModel.sensitivityFromThreshold(3.8)).toBe('LOW');
    expect(UserPreferencesModel.sensitivityFromThreshold(5)).toBe('LOW');
  });

  it('detects changes to discovery filters only', () => {
    const base = prefs({ streamingProviders: ['8', '337'] });
    expect(UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, darkTheme: false }))).toBe(false);
    expect(UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, cinemaRadiusKm: 50 }))).toBe(false);
    expect(
      UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, streamingProviders: ['337', '8'] }))
    ).toBe(false);
    expect(UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, minRating: 6 }))).toBe(true);
    expect(UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, defaultRegion: 'BR' }))).toBe(true);
    expect(
      UserPreferencesModel.haveDiscoveryFiltersChanged(base, prefs({ ...base, streamingProviders: ['8'] }))
    ).toBe(true);
  });
});

describe('DomainValidator.validatePreferences (US8 AC01)', () => {
  it('accepts defaults and boundary values', () => {
    expect(DomainValidator.validatePreferences(prefs())).toEqual(prefs());
    expect(() => DomainValidator.validatePreferences(prefs({ cinemaRadiusKm: 1 }))).not.toThrow();
    expect(() => DomainValidator.validatePreferences(prefs({ cinemaRadiusKm: 100 }))).not.toThrow();
    expect(() => DomainValidator.validatePreferences(prefs({ minRating: 0 }))).not.toThrow();
    expect(() => DomainValidator.validatePreferences(prefs({ minRating: 10 }))).not.toThrow();
    expect(() => DomainValidator.validatePreferences(prefs({ minReleaseYear: 1888 }))).not.toThrow();
  });

  it('normalizes region and de-duplicates providers', () => {
    const result = DomainValidator.validatePreferences(
      prefs({ defaultRegion: ' br ', streamingProviders: ['8', ' 8 ', '', '337'] })
    );
    expect(result.defaultRegion).toBe('BR');
    expect(result.streamingProviders).toEqual(['8', '337']);
  });

  it.each<[string, Partial<UserPreferences>]>([
    ['radius below 1 km', { cinemaRadiusKm: 0.5 }],
    ['radius above 100 km', { cinemaRadiusKm: 101 }],
    ['radius NaN', { cinemaRadiusKm: Number.NaN }],
    ['empty region', { defaultRegion: '  ' }],
    ['invalid region code', { defaultRegion: 'Portugal' }],
    ['rating below 0', { minRating: -0.1 }],
    ['rating above 10', { minRating: 10.5 }],
    ['year before 1888', { minReleaseYear: 1887 }],
    ['non-integer year', { minReleaseYear: 1999.5 }],
    ['zero shake threshold', { shakeThreshold: 0 }],
    ['negative shake threshold', { shakeThreshold: -1 }],
  ])('rejects %s with InvalidDataError', (_label, overrides) => {
    expect(() => DomainValidator.validatePreferences(prefs(overrides))).toThrow(InvalidDataError);
  });
});
