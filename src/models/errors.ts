/**
 * Custom Domain Errors for CineTrackReact (Pure TypeScript)
 */

export class InvalidDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidDataError';
    Object.setPrototypeOf(this, InvalidDataError.prototype);
  }
}

export class InvalidRatingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidRatingError';
    Object.setPrototypeOf(this, InvalidRatingError.prototype);
  }
}
