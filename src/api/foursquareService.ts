import { Config } from '../constants/config';
import { Coordinates, FoursquareMapper, FsqSearchResponseDto } from '../models/FoursquareMapper';
import { Cinema } from '../types';

const API_KEY = process.env.EXPO_PUBLIC_FOURSQUARE_API_KEY ?? '';
const API_VERSION = '2025-06-17';
/** Foursquare "Movie Theater" category (includes indie theaters and drive-ins). */
const MOVIE_THEATER_CATEGORY_ID = '4bf58dd8d48988d17f941735';
const RESULT_LIMIT = 20;
/** Free (Pro) fields only: website, tel and date_refreshed feed the quality filter. */
const FIELDS = 'fsq_place_id,name,latitude,longitude,distance,location,website,tel,date_refreshed';

export class FoursquareError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'FoursquareError';
    Object.setPrototypeOf(this, FoursquareError.prototype);
  }
}

/**
 * REST client for the Foursquare Places API (US5 AC03).
 */
export const FoursquareService = {
  async searchNearbyCinemas(origin: Coordinates, radiusKm: number, signal?: AbortSignal): Promise<Cinema[]> {
    if (!API_KEY) {
      throw new FoursquareError(
        'Chave da API Foursquare em falta. Configure EXPO_PUBLIC_FOURSQUARE_API_KEY no ficheiro .env.'
      );
    }

    const query = new URLSearchParams({
      ll: `${origin.latitude},${origin.longitude}`,
      radius: String(Math.round(radiusKm * 1000)),
      fsq_category_ids: MOVIE_THEATER_CATEGORY_ID,
      sort: 'DISTANCE',
      limit: String(RESULT_LIMIT),
      fields: FIELDS,
    });

    let response: Response;
    try {
      response = await fetch(`${Config.api.foursquareBaseUrl}/places/search?${query.toString()}`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${API_KEY}`,
          'X-Places-Api-Version': API_VERSION,
        },
        signal,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
      throw new FoursquareError('Sem ligação à Internet ou o Foursquare não está acessível.');
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new FoursquareError('Chave da API Foursquare inválida.', 401);
      }
      if (response.status === 429) {
        throw new FoursquareError('Demasiados pedidos ao Foursquare. Tente novamente mais tarde.', 429);
      }
      throw new FoursquareError(`Erro do Foursquare (HTTP ${response.status}).`, response.status);
    }

    return FoursquareMapper.toCinemas((await response.json()) as FsqSearchResponseDto, origin);
  },
};
