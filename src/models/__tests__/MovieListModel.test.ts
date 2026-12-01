import { createMovieListEntity } from '../MovieListModel';
import { InvalidDataError } from '../errors';

describe('MovieListModel (Pure TypeScript Domain)', () => {
  it('creates a trimmed MovieList entity with generated id and timestamp', () => {
    const list = createMovieListEntity('  Clássicos de Sci-Fi  ');
    expect(list.name).toBe('Clássicos de Sci-Fi');
    expect(list.listId.length).toBeGreaterThan(0);
    expect(() => new Date(list.createdAt).toISOString()).not.toThrow();
  });

  it('uses explicit listId when provided', () => {
    const list = createMovieListEntity('Favoritos', 'custom-id-123');
    expect(list.listId).toBe('custom-id-123');
  });

  it('throws InvalidDataError when list name is blank', () => {
    expect(() => createMovieListEntity('')).toThrow(InvalidDataError);
    expect(() => createMovieListEntity('    ')).toThrow(InvalidDataError);
  });
});
