import { Cinema } from '../types';

/**
 * Pure URL builders for opening directions to a cinema (US5 AC06).
 */

/** Native maps app: geo: on Android, Apple Maps (maps://) on iOS. */
export function buildNativeMapsUrl(cinema: Cinema, platform: string): string {
  const { latitude, longitude } = cinema;
  const label = encodeURIComponent(cinema.name);
  return platform === 'ios'
    ? `maps://?daddr=${latitude},${longitude}&q=${label}`
    : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`;
}

/** Google Maps web fallback. */
export function buildWebMapsUrl(cinema: Cinema): string {
  return `https://www.google.com/maps/search/?api=1&query=${cinema.latitude},${cinema.longitude}`;
}
