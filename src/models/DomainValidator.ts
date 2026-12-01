import { InvalidDataError, InvalidRatingError } from './errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
}
