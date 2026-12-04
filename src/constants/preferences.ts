/**
 * Selectable options for the Preferences UI (US8).
 * Provider IDs verified against TMDB /watch/providers/movie?watch_region=PT.
 */

export interface RegionOption {
  code: string;
  label: string;
}

export interface StreamingProviderOption {
  id: string;
  name: string;
}

export const REGION_OPTIONS: ReadonlyArray<RegionOption> = [
  { code: 'PT', label: 'Portugal' },
  { code: 'BR', label: 'Brasil' },
  { code: 'ES', label: 'Espanha' },
  { code: 'FR', label: 'França' },
  { code: 'GB', label: 'Reino Unido' },
  { code: 'US', label: 'Estados Unidos' },
];

export const STREAMING_PROVIDER_OPTIONS: ReadonlyArray<StreamingProviderOption> = [
  { id: '8', name: 'Netflix' },
  { id: '119', name: 'Prime Video' },
  { id: '337', name: 'Disney+' },
  { id: '1899', name: 'HBO Max' },
  { id: '350', name: 'Apple TV+' },
  { id: '1773', name: 'SkyShowtime' },
  { id: '63', name: 'Filmin' },
  { id: '11', name: 'MUBI' },
  { id: '452', name: 'RTP Play' },
  { id: '1900', name: 'OPTO SIC' },
];
