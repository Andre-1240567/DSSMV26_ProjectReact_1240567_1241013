/**
 * Pure helpers for showing, on search results, which of the user's lists
 * already contain each movie.
 */

export interface ListContents {
  listName: string;
  tmdbIds: number[];
}

/** Map of TMDB id to the names of the lists containing that movie, sorted by name. */
export function buildListMembership(lists: ListContents[]): Record<number, string[]> {
  const membership: Record<number, string[]> = {};
  for (const { listName, tmdbIds } of lists) {
    for (const tmdbId of new Set(tmdbIds)) {
      if (tmdbId <= 0) continue;
      (membership[tmdbId] ??= []).push(listName);
    }
  }
  for (const names of Object.values(membership)) {
    names.sort((a, b) => a.localeCompare(b, 'pt-PT'));
  }
  return membership;
}

/** First `max` list names to show as pills, and how many are left for a "+N" pill. */
export function visibleListPills(names: string[], max = 3): { shown: string[]; hiddenCount: number } {
  return { shown: names.slice(0, max), hiddenCount: Math.max(names.length - max, 0) };
}
