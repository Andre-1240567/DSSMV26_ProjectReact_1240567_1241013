import { Movie, SavedMovie, WatchStatus } from '../types';
import { WATCH_STATUS_LABELS } from './SavedMovieModel';
import { TmdbMapper } from './TmdbMapper';

const TMDB_MOVIE_BASE_URL = 'https://www.themoviedb.org/movie/';
const MAX_OVERVIEW_LENGTH = 300;

export interface ShareDetailsInput {
  title: string;
  releaseYear?: number;
  overview?: string;
  tmdbId?: number;
  score?: number;
  comment?: string;
  status?: WatchStatus;
}

function truncateOverview(overview: string): string {
  const trimmed = overview.trim();
  if (trimmed.length <= MAX_OVERVIEW_LENGTH) {
    return trimmed;
  }
  return `${trimmed.slice(0, MAX_OVERVIEW_LENGTH)}…`;
}

/**
 * Pure TypeScript domain formatter for external movie sharing (US11).
 * Zero React Native dependencies.
 */
export class MovieShareFormatter {
  static formatDetails(input: ShareDetailsInput): string {
    const title = input.title?.trim() ?? '';
    if (title.length === 0) {
      return '';
    }

    const lines: string[] = [];

    const header =
      input.releaseYear && input.releaseYear > 0
        ? `🎬 ${title} (${input.releaseYear})`
        : `🎬 ${title}`;
    lines.push(header, '');

    if (typeof input.score === 'number' && input.score > 0) {
      lines.push(`⭐ Avaliação: ${input.score.toFixed(1)} / 5.0 ★`);
    }

    const trimmedComment = input.comment?.trim() ?? '';
    if (trimmedComment.length > 0) {
      lines.push(`📝 Comentário: "${trimmedComment}"`);
    }

    if (input.status) {
      lines.push(`📌 Estado: ${WATCH_STATUS_LABELS[input.status]}`);
    }

    const trimmedOverview = input.overview?.trim() ?? '';
    if (trimmedOverview.length > 0) {
      lines.push('', '📖 Sinopse:', truncateOverview(trimmedOverview));
    }

    if (typeof input.tmdbId === 'number' && input.tmdbId > 0) {
      lines.push('', `🔗 TMDB: ${TMDB_MOVIE_BASE_URL}${input.tmdbId}`);
    }

    lines.push('', 'Partilhado via CineTrack 🍿');
    return lines.join('\n');
  }

  static formatSavedMovie(movie: SavedMovie | null | undefined): string {
    if (!movie) return '';

    return this.formatDetails({
      title: movie.title,
      releaseYear: movie.releaseYear,
      overview: movie.overview,
      tmdbId: movie.tmdbId,
      score: movie.rating?.score,
      comment: movie.rating?.comment,
      status: movie.status,
    });
  }

  static formatMovie(movie: Movie | null | undefined): string {
    if (!movie) return '';

    return this.formatDetails({
      title: movie.title,
      releaseYear: TmdbMapper.releaseYear(movie.releaseDate) ?? undefined,
      overview: movie.overview,
      tmdbId: movie.id,
    });
  }

  static formatList(listName: string, movies: readonly SavedMovie[] | null | undefined): string {
    const effectiveName = listName?.trim() || 'Lista CineTrack';
    const items = (movies ?? []).filter(Boolean);

    const lines: string[] = [
      `🎬 ${effectiveName}`,
      `🍿 Total: ${items.length} ${items.length === 1 ? 'filme' : 'filmes'}`,
      '',
    ];

    if (items.length === 0) {
      lines.push('(Sem filmes nesta lista)');
    } else {
      items.forEach((movie, index) => {
        const parts: string[] = [`${index + 1}. ${movie.title.trim() || 'Sem título'}`];
        if (movie.releaseYear > 0) {
          parts.push(`(${movie.releaseYear})`);
        }
        if (movie.rating && movie.rating.score > 0) {
          parts.push(`- ⭐ ${movie.rating.score.toFixed(1)}/5.0`);
        }
        parts.push(`[${WATCH_STATUS_LABELS[movie.status]}]`);
        lines.push(parts.join(' '));
      });
    }

    lines.push('', 'Partilhado via CineTrack 🍿');
    return lines.join('\n');
  }
}
