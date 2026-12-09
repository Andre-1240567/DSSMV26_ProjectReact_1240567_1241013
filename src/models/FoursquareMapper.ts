import { Cinema } from '../types';

/**
 * Foursquare Places API DTOs (subset) and pure mapping to the Cinema model (US5 AC03).
 */

export interface FsqPlaceDto {
  fsq_place_id?: string;
  name?: string;
  latitude?: number;
  longitude?: number;
  distance?: number;
  rating?: number | null;
  location?: {
    address?: string;
    locality?: string;
    formatted_address?: string;
  };
}

export interface FsqSearchResponseDto {
  results?: FsqPlaceDto[];
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6_371_000;

/** Great-circle distance in meters (used when Foursquare omits `distance`). */
export function distanceInMeters(from: Coordinates, to: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.latitude)) * Math.cos(toRad(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a)));
}

/** "850 m" below 1 km, otherwise "2,3 km" (pt-PT decimal comma). */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

export class FoursquareMapper {
  /** Returns null for places without an id, a name or valid coordinates. */
  static toCinema(dto: FsqPlaceDto, origin: Coordinates): Cinema | null {
    const { fsq_place_id: id, latitude, longitude } = dto;
    const name = dto.name?.trim();
    if (!id || !name || typeof latitude !== 'number' || typeof longitude !== 'number') {
      return null;
    }

    return {
      id,
      name,
      address:
        dto.location?.formatted_address?.trim() ||
        [dto.location?.address, dto.location?.locality].filter(Boolean).join(', ') ||
        'Morada indisponível',
      latitude,
      longitude,
      distanceMeters: dto.distance ?? distanceInMeters(origin, { latitude, longitude }),
      rating: dto.rating ?? undefined,
    };
  }

  /** Valid cinemas sorted from nearest to farthest. */
  static toCinemas(dto: FsqSearchResponseDto, origin: Coordinates): Cinema[] {
    return (dto.results ?? [])
      .map((place) => this.toCinema(place, origin))
      .filter((cinema): cinema is Cinema => cinema !== null)
      .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0));
  }
}
