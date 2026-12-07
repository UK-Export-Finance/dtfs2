const {
  isValidMongoId,
  isValidUkefNumericId,
  isValidPartyUrn,
  isValidNumericId,
  isValidCurrencyCode,
  isValidTeamId,
  sanitizeUsername,
  isValidDate,
} = require('./validateIds');

describe('validateIds', () => {
  describe('isValidMongoId', () => {
    it('should return false if an id is not provided', () => {
      // Arrange & Act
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

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidMongoId({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidMongoId([]);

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

  describe('isValidPartyUrn', () => {
    it('should return false if a URN is not provided', () => {
      // Arrange & Act
      const result = isValidPartyUrn();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if an party URN is not a valid URN', () => {
      // Arrange & Act
      const result = isValidPartyUrn('12345');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidPartyUrn({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidPartyUrn([]);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if the party URN is a valid URN', () => {
      // Arrange & Act
      const result = isValidPartyUrn('00364783');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidUkefNumericId', () => {
    it('should return false if an id is not provided', () => {
      // Arrange & Act
      const result = isValidUkefNumericId();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if an id is not a valid UKEF id', () => {
      // Arrange & Act
      const result = isValidUkefNumericId('12345');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidUkefNumericId({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidUkefNumericId([]);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if an id is a valid UKEF id', () => {
      // Arrange & Act
      const result = isValidUkefNumericId('0036478312');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidNumericId', () => {
    it('should return false if a URN is not provided', () => {
      // Arrange & Act
      const result = isValidNumericId();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if an id is not a valid numeric id', () => {
      // Arrange & Act
      const result = isValidNumericId('abc');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidNumericId({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidNumericId([]);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if an id is a valid numeric id', () => {
      // Arrange & Act
      const result = isValidNumericId('00364783');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidCurrencyCode', () => {
    it('should return false if a currency code is not provided', () => {
      // Arrange & Act
      const result = isValidCurrencyCode();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if a code is not a valid currency code', () => {
      // Arrange & Act
      const result = isValidCurrencyCode('12345');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidCurrencyCode({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidCurrencyCode([]);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if a code is a valid currency code', () => {
      // Arrange & Act
      const result = isValidCurrencyCode('USD');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('isValidTeamId', () => {
    it('should return false if a team id is not provided', () => {
      // Arrange & Act
      const result = isValidTeamId();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if the team id is not a valid', () => {
      // Arrange & Act
      const result = isValidTeamId('12345');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty object', () => {
      // Arrange & Act
      const result = isValidTeamId({});

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false if provided an empty array', () => {
      // Arrange & Act
      const result = isValidTeamId([]);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true if a team id is a valid currency code', () => {
      // Arrange & Act
      const result = isValidTeamId('UNDERWRITERS');

      // Assert
      expect(result).toEqual(true);
    });
  });

  describe('sanitizeUsername', () => {
    it('should not change an alphanumeric string', () => {
      // Arrange & Act
      const result = sanitizeUsername('ABC123');

      // Assert
      expect(result).toEqual('ABC123');
    });

    it('should escape dangerous characters', () => {
      // Arrange & Act
      const result = sanitizeUsername(`/aa"a'a<`);

      // Assert
      expect(result).toEqual('&#x2F;aa&quot;a&#x27;a&lt;');
    });
  });

  describe('isValidDate', () => {
    it('should return false if a date is not provided', () => {
      // Arrange & Act
      const result = isValidDate();

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for null date', () => {
      // Arrange & Act
      const result = isValidDate(null);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for empty string', () => {
      // Arrange & Act
      const result = isValidDate('');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for invalid date format (DD-MM-YYYY)', () => {
      // Arrange & Act
      const result = isValidDate('01-01-2026');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for invalid date format (MM/DD/YYYY)', () => {
      // Arrange & Act
      const result = isValidDate('01/01/2026');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for invalid date format (ISO 8601 with time)', () => {
      // Arrange & Act
      const result = isValidDate('2026-01-01T00:00:00Z');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for path traversal attempt (../ pattern)', () => {
      // Arrange & Act
      const result = isValidDate('../../../healthcheck');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for path traversal attempt with partial date format', () => {
      // Arrange & Act
      const result = isValidDate('../2026-01-01');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for absolute path attempt', () => {
      // Arrange & Act
      const result = isValidDate('/v1/healthcheck');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for non-existent date (Feb 30)', () => {
      // Arrange & Act
      const result = isValidDate('2026-02-30');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for non-numeric date components', () => {
      // Arrange & Act
      const result = isValidDate('abcd-ef-gh');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date with extra path segments', () => {
      // Arrange & Act
      const result = isValidDate('2026-01-01/../../etc/passwd');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date with URL encoding', () => {
      // Arrange & Act
      const result = isValidDate('2026-01-01%2F..%2healthcheck');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date without leading zeros (single digit month)', () => {
      // Arrange & Act
      const result = isValidDate('2026-1-01');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date without leading zeros (single digit day)', () => {
      // Arrange & Act
      const result = isValidDate('2026-01-1');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date with slash delimiters (slash instead of dash)', () => {
      // Arrange & Act
      const result = isValidDate('2026/01/01');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for date with dot delimiters (dot instead of dash)', () => {
      // Arrange & Act
      const result = isValidDate('2026.01.01');

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for integer input (not a string)', () => {
      // Arrange & Act
      const result = isValidDate(20261201);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for array input', () => {
      // Arrange & Act
      const result = isValidDate(['2026-01-01']);

      // Assert
      expect(result).toEqual(false);
    });

    it('should return false for object input', () => {
      // Arrange & Act
      const result = isValidDate({ date: '2026-01-01' });

      // Assert
      expect(result).toEqual(false);
    });

    it('should return true for valid date (YYYY-MM-DD)', () => {
      // Arrange & Act
      const result = isValidDate('2026-12-01');

      // Assert
      expect(result).toEqual(true);
    });

    it('should return true for valid date (Jan 1)', () => {
      // Arrange & Act
      const result = isValidDate('2026-01-01');

      // Assert
      expect(result).toEqual(true);
    });

    it('should return true for valid date (Dec 31)', () => {
      // Arrange & Act
      const result = isValidDate('2026-12-31');

      // Assert
      expect(result).toEqual(true);
    });

    it('should return true for valid leap year date', () => {
      // Arrange & Act
      const result = isValidDate('2024-02-29');

      // Assert
      expect(result).toEqual(true);
    });

    it('should return false for invalid leap year date (2026 is not a leap year)', () => {
      // Arrange & Act
      const result = isValidDate('2026-02-29');

      // Assert
      expect(result).toEqual(false);
    });
  });
});
