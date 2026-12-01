/**
 * Domain Models & Type Definitions for CineTrackReact (Pure TypeScript)
 */

export enum WatchStatus {
  PLAN_TO_WATCH = 'PLAN_TO_WATCH',
  WATCHING = 'WATCHING',
  WATCHED = 'WATCHED',
  FAVORITE = 'FAVORITE',
}

export enum SavedMovieSortOption {
  TITLE_ASC = 'TITLE_ASC',
  TITLE_DESC = 'TITLE_DESC',
  RATING_DESC = 'RATING_DESC',
  RATING_ASC = 'RATING_ASC',
  YEAR_DESC = 'YEAR_DESC',
  YEAR_ASC = 'YEAR_ASC',
  DATE_ADDED_DESC = 'DATE_ADDED_DESC',
}

export interface User {
  userId: string;
  name: string;
  email: string;
  registrationDate: string;
}

export interface MovieList {
  listId: string;
  name: string;
  createdAt: string;
  movieCount?: number;
}

export interface Rating {
  ratingId: string;
  score: number;
  comment: string;
  createdAt: string;
}

export interface SavedMovie {
  internalId: string;
  tmdbId: number;
  title: string;
  posterPath: string | null;
  releaseYear: number;
  overview: string;
  status: WatchStatus;
  rating?: Rating;
  addedAt: string;
}

export interface Movie {
  id: number;
  title: string;
  originalTitle?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string;
  voteAverage: number;
  voteCount: number;
  genres?: string[];
  genreIds?: number[];
  runtime?: number;
  trailerKey?: string;
}

export interface WatchProvider {
  providerId: number;
  name: string;
  logoPath: string;
  accessType: 'flatrate' | 'rent' | 'buy';
}

export interface Cinema {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceMeters?: number;
  rating?: number;
}

export interface UserPreferences {
  cinemaRadiusKm: number;
  defaultRegion: string;
  minRating: number;
  minReleaseYear: number;
  streamingProviders: string[];
  shakeThreshold: number;
  darkTheme: boolean;
}

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  ListsTab: undefined;
  SearchTab: undefined;
  CinemasTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  ListDetails: { listId: string; listName: string };
  MovieDetails: { movieId: number; title: string };
};
