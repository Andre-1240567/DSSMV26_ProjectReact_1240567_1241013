import { UserPreferences } from '../types';
import { InvalidDataError, InvalidRatingError } from './errors';
import {
  FIRST_FILM_YEAR,
  MAX_CINEMA_RADIUS_KM,
  MAX_TMDB_RATING,
  MIN_CINEMA_RADIUS_KM,
  MIN_TMDB_RATING,
} from './UserPreferencesModel';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGION_REGEX = /^[A-Z]{2}$/;

/**
 * Pure TypeScript domain validation rules for CineTrackReact.
 * Decoupled from React Native, Expo, and Firebase SDK dependencies.
 */
export class DomainValidator {
  static validateName(name: string): string {
    const trimmed = name?.trim() ?? '';
    if (trimmed.length < 2) {
      throw new InvalidDataError('O nome deve ter pelo menos 2 carateres.');
    }
    return trimmed;
  }

  static validateEmail(email: string): string {
    const normalized = email?.trim().toLowerCase() ?? '';
    if (!EMAIL_REGEX.test(normalized)) {
      throw new InvalidDataError('Introduza um endereço de email válido.');
    }
    return normalized;
  }

  static validatePassword(password: string): string {
    if (!password || password.length < 6) {
      throw new InvalidDataError('A palavra-passe deve ter pelo menos 6 carateres.');
    }
    return password;
  }

  static validateLoginInput(email: string, password: string): { email: string; password: string } {
    return {
      email: this.validateEmail(email),
      password: this.validatePassword(password),
    };
  }

  static validateRegistrationInput(
    name: string,
    email: string,
    password: string,
    confirmPassword: string
  ): { name: string; email: string; password: string } {
    const validName = this.validateName(name);
    const validEmail = this.validateEmail(email);
    const validPassword = this.validatePassword(password);

    if (validPassword !== confirmPassword) {
      throw new InvalidDataError('As palavras-passe não coincidem.');
    }

    return {
      name: validName,
      email: validEmail,
      password: validPassword,
    };
  }

  static validateListName(name: string): string {
    const trimmed = name?.trim() ?? '';
    if (trimmed.length === 0) {
      throw new InvalidDataError('O nome da lista não pode estar vazio.');
    }
    return trimmed;
  }

  static validateRatingScore(score: number): number {
    if (Number.isNaN(score) || score < 1.0 || score > 5.0) {
      throw new InvalidRatingError('A classificação deve estar entre 1.0 e 5.0 estrelas.');
    }
    return score;
  }

  /**
   * Validates and normalizes local user preferences (US8 AC01).
   * Throws InvalidDataError on the first violated rule, so invalid data is never persisted.
   */
  static validatePreferences(prefs: UserPreferences): UserPreferences {
    const { cinemaRadiusKm, minRating, minReleaseYear, shakeThreshold } = prefs;

    if (
      !Number.isFinite(cinemaRadiusKm) ||
      cinemaRadiusKm < MIN_CINEMA_RADIUS_KM ||
      cinemaRadiusKm > MAX_CINEMA_RADIUS_KM
    ) {
      throw new InvalidDataError(
        `O raio de pesquisa deve estar entre ${MIN_CINEMA_RADIUS_KM} e ${MAX_CINEMA_RADIUS_KM} km.`
      );
    }

    const region = prefs.defaultRegion?.trim().toUpperCase() ?? '';
    if (!REGION_REGEX.test(region)) {
      throw new InvalidDataError('A região deve ser um código de país com 2 letras (ex.: PT).');
    }

    if (!Number.isFinite(minRating) || minRating < MIN_TMDB_RATING || minRating > MAX_TMDB_RATING) {
      throw new InvalidDataError(
        `A nota mínima deve estar entre ${MIN_TMDB_RATING.toFixed(1)} e ${MAX_TMDB_RATING.toFixed(1)}.`
      );
    }

    if (
      !Number.isInteger(minReleaseYear) ||
      (minReleaseYear !== 0 && minReleaseYear < FIRST_FILM_YEAR)
    ) {
      throw new InvalidDataError(
        `O ano mínimo deve ser 0 (sem filtro) ou igual/superior a ${FIRST_FILM_YEAR}.`
      );
    }

    if (!Number.isFinite(shakeThreshold) || shakeThreshold <= 0) {
      throw new InvalidDataError('A sensibilidade do acelerómetro deve ser superior a 0.');
    }

    if (typeof prefs.darkTheme !== 'boolean') {
      throw new InvalidDataError('A preferência de tema é inválida.');
    }

    const providers = Array.isArray(prefs.streamingProviders) ? prefs.streamingProviders : [];

    return {
      cinemaRadiusKm,
      defaultRegion: region,
      minRating,
      minReleaseYear,
      streamingProviders: Array.from(
        new Set(providers.map((id) => String(id).trim()).filter((id) => id.length > 0))
      ),
      shakeThreshold,
      darkTheme: prefs.darkTheme,
    };
  }
}
