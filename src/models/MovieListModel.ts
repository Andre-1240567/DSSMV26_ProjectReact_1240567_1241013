import { MovieList } from '../types';
import { DomainValidator } from './DomainValidator';

function generateListId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `list_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Pure TypeScript factory for MovieList domain entities (MVC Model Layer).
 */
export function createMovieListEntity(rawName: string, listId?: string): MovieList {
  const name = DomainValidator.validateListName(rawName);
  const resolvedId = listId?.trim() || generateListId();

  return {
    listId: resolvedId,
    name,
    createdAt: new Date().toISOString(),
  };
}
