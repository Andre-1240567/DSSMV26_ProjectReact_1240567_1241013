import { DomainValidator } from '../DomainValidator';
import { InvalidDataError, InvalidRatingError } from '../errors';

describe('DomainValidator (Pure TypeScript Domain)', () => {
  it('accepts and normalizes valid login input', () => {
    const result = DomainValidator.validateLoginInput('  Andre@ISEP.IPP.PT ', '123456');
    expect(result).toEqual({ email: 'andre@isep.ipp.pt', password: '123456' });
  });

  it('throws InvalidDataError for invalid email or short password', () => {
    expect(() => DomainValidator.validateLoginInput('invalid-email', '123456')).toThrow(InvalidDataError);
    expect(() => DomainValidator.validateLoginInput('user@isep.pt', '12345')).toThrow(InvalidDataError);
  });

  it('validates registration details and matching passwords', () => {
    const result = DomainValidator.validateRegistrationInput(
      '  André Moreira  ',
      'andre@isep.pt',
      'secret123',
      'secret123'
    );
    expect(result).toEqual({
      name: 'André Moreira',
      email: 'andre@isep.pt',
      password: 'secret123',
    });

    expect(() =>
      DomainValidator.validateRegistrationInput('A', 'andre@isep.pt', 'secret123', 'secret123')
    ).toThrow(InvalidDataError);
    expect(() =>
      DomainValidator.validateRegistrationInput('André', 'andre@isep.pt', 'secret123', 'different')
    ).toThrow(InvalidDataError);
  });

  it('validates and trims list names', () => {
    expect(DomainValidator.validateListName('  Favoritos  ')).toBe('Favoritos');
    expect(() => DomainValidator.validateListName('   ')).toThrow(InvalidDataError);
  });

  it('enforces rating score bounds [1.0, 5.0]', () => {
    expect(DomainValidator.validateRatingScore(4.5)).toBe(4.5);
    expect(() => DomainValidator.validateRatingScore(0.5)).toThrow(InvalidRatingError);
    expect(() => DomainValidator.validateRatingScore(5.5)).toThrow(InvalidRatingError);
  });
});
