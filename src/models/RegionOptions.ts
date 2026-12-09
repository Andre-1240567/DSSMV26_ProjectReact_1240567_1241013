import { RegionOption } from '../constants/preferences';

/**
 * Pure helpers for the streaming region picker (US8).
 */

export interface TmdbRegionDto {
  iso_3166_1: string;
  english_name?: string;
  native_name?: string;
}

export interface TmdbRegionsResponseDto {
  results?: TmdbRegionDto[];
}

/** Lowercase without accents, so "japao" matches "Japão". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** TMDB regions (requested in pt-PT) as options sorted by Portuguese name. */
export function toRegionOptions(dto: TmdbRegionsResponseDto): RegionOption[] {
  return (dto.results ?? [])
    .filter((region) => /^[A-Z]{2}$/.test(region.iso_3166_1 ?? ''))
    .map((region) => ({
      code: region.iso_3166_1,
      label: region.native_name?.trim() || region.english_name?.trim() || region.iso_3166_1,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-PT'));
}

/** Regions whose name or code contains the query, at most `limit` of them. */
export function searchRegions(options: ReadonlyArray<RegionOption>, query: string, limit = 12): RegionOption[] {
  const needle = normalize(query);
  if (needle.length === 0) return [];
  return options
    .filter((option) => normalize(option.label).includes(needle) || option.code.toLowerCase() === needle)
    .slice(0, limit);
}
