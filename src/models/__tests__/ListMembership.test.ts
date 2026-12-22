import { buildListMembership, visibleListPills } from '../ListMembership';

describe('ListMembership (list pills on search results)', () => {
  it('maps each movie to the lists that contain it, sorted by name', () => {
    const membership = buildListMembership([
      { listName: 'Ver mais tarde', tmdbIds: [438631, 27205] },
      { listName: 'Favoritos', tmdbIds: [438631] },
      { listName: 'Ação', tmdbIds: [27205] },
    ]);
    expect(membership).toEqual({
      438631: ['Favoritos', 'Ver mais tarde'],
      27205: ['Ação', 'Ver mais tarde'],
    });
  });

  it('ignores duplicates inside a list and movies without a TMDB id', () => {
    expect(buildListMembership([{ listName: 'Favoritos', tmdbIds: [1, 1, 0, -3] }])).toEqual({ 1: ['Favoritos'] });
    expect(buildListMembership([])).toEqual({});
  });

  it('limits the pills and counts the rest', () => {
    expect(visibleListPills(['A', 'B', 'C', 'D', 'E'])).toEqual({ shown: ['A', 'B', 'C'], hiddenCount: 2 });
    expect(visibleListPills(['A'])).toEqual({ shown: ['A'], hiddenCount: 0 });
    expect(visibleListPills([])).toEqual({ shown: [], hiddenCount: 0 });
  });
});
