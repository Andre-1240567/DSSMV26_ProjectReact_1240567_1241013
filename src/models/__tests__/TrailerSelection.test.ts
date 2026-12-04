import { TmdbMapper, TmdbVideoDto } from '../TmdbMapper';
import { buildYouTubeAppUrl, buildYouTubeWebUrl } from '../TrailerLinks';

function video(overrides: Partial<TmdbVideoDto>): TmdbVideoDto {
  return {
    key: 'key',
    site: 'YouTube',
    type: 'Trailer',
    official: true,
    iso_639_1: 'en',
    published_at: '2021-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('TmdbMapper.selectOfficialTrailerKey (US10 AC02)', () => {
  it('returns null when there are no suitable videos', () => {
    expect(TmdbMapper.selectOfficialTrailerKey([])).toBeNull();
    expect(TmdbMapper.selectOfficialTrailerKey(undefined)).toBeNull();
    expect(
      TmdbMapper.selectOfficialTrailerKey([
        video({ key: 'vimeo', site: 'Vimeo' }),
        video({ key: 'clip', type: 'Clip' }),
        video({ key: 'bts', type: 'Behind the Scenes' }),
        video({ key: '  ' }),
      ])
    ).toBeNull();
  });

  it('prefers a Trailer over a Teaser, even a newer one', () => {
    expect(
      TmdbMapper.selectOfficialTrailerKey([
        video({ key: 'teaser', type: 'Teaser', published_at: '2026-10-30T00:00:00.000Z' }),
        video({ key: 'trailer' }),
      ])
    ).toBe('trailer');
  });

  it('prefers official over unofficial trailers', () => {
    expect(
      TmdbMapper.selectOfficialTrailerKey([
        video({ key: 'fan', official: false, iso_639_1: 'pt' }),
        video({ key: 'official' }),
      ])
    ).toBe('official');
  });

  it('prefers Portuguese, then English, then other languages', () => {
    expect(
      TmdbMapper.selectOfficialTrailerKey([
        video({ key: 'fr', iso_639_1: 'fr' }),
        video({ key: 'en', iso_639_1: 'en' }),
        video({ key: 'pt', iso_639_1: 'pt' }),
      ])
    ).toBe('pt');
    expect(
      TmdbMapper.selectOfficialTrailerKey([video({ key: 'fr', iso_639_1: 'fr' }), video({ key: 'en' })])
    ).toBe('en');
  });

  it('breaks ties with the most recently published trailer', () => {
    expect(
      TmdbMapper.selectOfficialTrailerKey([
        video({ key: 'first', iso_639_1: 'pt', published_at: '2020-09-09T00:00:00.000Z' }),
        video({ key: 'main', iso_639_1: 'pt', published_at: '2021-07-22T00:00:00.000Z' }),
      ])
    ).toBe('main');
  });

  it('falls back to a teaser when no trailer exists', () => {
    expect(
      TmdbMapper.selectOfficialTrailerKey([video({ key: 'clip', type: 'Clip' }), video({ key: 'teaser', type: 'Teaser' })])
    ).toBe('teaser');
  });
});

describe('TrailerLinks (US10 AC03)', () => {
  it('builds native app deep links per platform', () => {
    expect(buildYouTubeAppUrl('n9xhJrPXop4', 'android')).toBe('vnd.youtube://n9xhJrPXop4');
    expect(buildYouTubeAppUrl('n9xhJrPXop4', 'ios')).toBe('youtube://watch?v=n9xhJrPXop4');
  });

  it('builds the web fallback URL', () => {
    expect(buildYouTubeWebUrl(' n9xhJrPXop4 ')).toBe('https://www.youtube.com/watch?v=n9xhJrPXop4');
  });
});
