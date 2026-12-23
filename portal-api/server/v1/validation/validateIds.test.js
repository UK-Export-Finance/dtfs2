const { CURRENCY, REGEX } = require('@ukef/dtfs2-common');
const { isValidMongoId, isValidRegex, isValidCurrencyCode, isValidMonth, isValidYear } = require('./validateIds');

describe('validateIds', () => {
  describe('isValidMongoId', () => {
    it('should return false if an id is not provided', () => {
      // Act
      const result = isValidMongoId();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if an id is not a valid mongo id', () => {
      // Arrange & Act
      const result = isValidMongoId('12345');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if an id is a valid mongo id', () => {
      // Arrange & Act
      const result = isValidMongoId('620a1aa095a618b12da38c7b');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidRegex', () => {
    const regex = REGEX.DATE_YEAR_DIGITS;

    it('should return false if input does not match regex', () => {
      // Arrange & Act
      const result = isValidRegex(regex, 'A');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if input matches regex', () => {
      // Arrange & Act
      const result = isValidRegex(regex, '123');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidCurrencyCode', () => {
    it('should return false if input is not a currency code', () => {
      // Arrange & Act
      const result = isValidCurrencyCode('AAA');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if input is a valid currency code', () => {
      // Arrange & Act
      const result = isValidCurrencyCode(CURRENCY.GBP);

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidMonth', () => {
    it('should return true for a valid month', () => {
      // Arrange & Act
      const result = isValidMonth(6);

      // Assert
      expect(result).toEqual(true);
    });

    it('should return false for a non-integer', () => {
      // Arrange & Act
      const result = isValidMonth(6.13);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for an integer over 12', () => {
      // Arrange & Act
      const result = isValidMonth(13);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for 0', () => {
      // Arrange & Act
      const result = isValidMonth(0);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for null', () => {
      // Arrange & Act
      const result = isValidMonth(null);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for a string representing url traversal', () => {
      // Arrange & Act
      const result = isValidMonth('../../../etc/passwd');

      // Assert
      expect(result).toEqual(false);
    });
  });

  describe('isValidYear', () => {
    it('should return true for a valid year', () => {
      // Arrange & Act
      const result = isValidYear(2023);

      // Assert
      expect(result).toEqual(true);
    });

    it('should return false for a non-integer', () => {
      // Arrange & Act
      const result = isValidYear(2023.1);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for an integer over 2100', () => {
      // Arrange & Act
      const result = isValidYear(3045);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for before 2000', () => {
      // Arrange & Act
      const result = isValidYear(1995);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for null', () => {
      // Arrange & Act
      const result = isValidYear(null);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for a string representing url traversal', () => {
      // Arrange & Act
      const result = isValidYear('../../../etc/passwd');

      // Assert
      expect(result).toEqual(false);
    });
  });
});
