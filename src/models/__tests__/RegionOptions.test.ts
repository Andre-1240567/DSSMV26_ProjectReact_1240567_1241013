import { searchRegions, toRegionOptions } from '../RegionOptions';

// Trimmed from TMDB /watch/providers/regions?language=pt-PT.
const response = {
  results: [
    { iso_3166_1: 'UA', english_name: 'Ukraine', native_name: 'Ucrânia' },
    { iso_3166_1: 'PT', english_name: 'Portugal', native_name: 'Portugal' },
    { iso_3166_1: 'JP', english_name: 'Japan', native_name: 'Japão' },
    { iso_3166_1: 'BR', english_name: 'Brazil', native_name: 'Brasil' },
    { iso_3166_1: 'XX1', english_name: 'Invalid' },
    { iso_3166_1: 'ZZ', english_name: 'Only English' },
  ],
};

describe('RegionOptions (US8 streaming region)', () => {
  it('maps TMDB regions to options sorted by Portuguese name', () => {
    expect(toRegionOptions(response)).toEqual([
      { code: 'BR', label: 'Brasil' },
      { code: 'JP', label: 'Japão' },
      { code: 'ZZ', label: 'Only English' },
      { code: 'PT', label: 'Portugal' },
      { code: 'UA', label: 'Ucrânia' },
    ]);
    expect(toRegionOptions({})).toEqual([]);
  });

  it('searches by name ignoring case and accents, or by exact code', () => {
    const options = toRegionOptions(response);
    expect(searchRegions(options, 'jap').map((o) => o.code)).toEqual(['JP']);
    expect(searchRegions(options, 'JAPAO').map((o) => o.code)).toEqual(['JP']);
    expect(searchRegions(options, 'ucr').map((o) => o.code)).toEqual(['UA']);
    expect(searchRegions(options, 'pt').map((o) => o.code)).toEqual(['PT']);
    expect(searchRegions(options, '   ')).toEqual([]);
  });

  it('limits the number of matches', () => {
    expect(searchRegions(toRegionOptions(response), 'a', 2)).toHaveLength(2);
  });
});
