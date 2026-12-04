import { Share } from 'react-native';
import { MovieShareFormatter } from '../models/MovieShareFormatter';
import { Movie, SavedMovie } from '../types';

async function invokeNativeShare(title: string, message: string): Promise<void> {
  if (!message) return;
  try {
    await Share.share({ title, message });
  } catch {
    // Cancelling or OS share errors are non-fatal (US11 AC04)
  }
}

/**
 * Native OS Share Sheet helper wrapping React Native Share API (US11).
 */
export const ShareService = {
  async shareMovie(movie: Movie): Promise<void> {
    const message = MovieShareFormatter.formatMovie(movie);
    await invokeNativeShare(movie.title, message);
  },

  async shareSavedMovie(movie: SavedMovie): Promise<void> {
    const message = MovieShareFormatter.formatSavedMovie(movie);
    await invokeNativeShare(movie.title, message);
  },

  async shareMovieList(listName: string, movies: SavedMovie[]): Promise<void> {
    const message = MovieShareFormatter.formatList(listName, movies);
    await invokeNativeShare(listName, message);
  },
};
