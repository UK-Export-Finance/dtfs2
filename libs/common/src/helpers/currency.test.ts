import { ALL_CURRENCIES_REGEX, CURRENCY, CURRENCY_REGEX } from '@ukef/constants';
import { CurrencyAndAmount } from '@ukef/types';
import { getFormattedCurrencyAndAmount, isCurrencyValid, formatCurrencyUpperCase } from './currency';

describe('currency helpers', () => {
  describe('currency regexes', () => {
    it('captures GEF currencies and excludes currencies outside the GEF list', () => {
      expect(CURRENCY_REGEX.exec('GBP')?.groups?.currency).toEqual('GBP');
      expect(CURRENCY_REGEX.test('AED')).toBe(false);
    });

    it('captures currencies from the full list and excludes unrecognised codes', () => {
      expect(ALL_CURRENCIES_REGEX.exec('AED')?.groups?.currency).toEqual('AED');
      expect(ALL_CURRENCIES_REGEX.test('XXX')).toBe(false);
    });
  });

  describe('getFormattedCurrencyAndAmount', () => {
    it('gets the formatted the current and amount string with thousands separated by comma', () => {
      // Arrange
      const currencyAndAmount: CurrencyAndAmount = {
        currency: 'GBP',
        amount: 1234567.89,
      };

      const expectedFormattedCurrencyAndAmount = 'GBP 1,234,567.89';

      // Act
      const formattedCurrencyAndAmount = getFormattedCurrencyAndAmount(currencyAndAmount);

      // Assert
      expect(formattedCurrencyAndAmount).toEqual(expectedFormattedCurrencyAndAmount);
    });

    it('gets the formatted the current and amount string with 2 decimal places when the amount has more than 2 decimal places', () => {
      // Arrange
      const currencyAndAmount: CurrencyAndAmount = {
        currency: 'GBP',
        amount: 1234567.89123,
      };

      const expectedFormattedCurrencyAndAmount = 'GBP 1,234,567.89';

      // Act
      const formattedCurrencyAndAmount = getFormattedCurrencyAndAmount(currencyAndAmount);

      // Assert
      expect(formattedCurrencyAndAmount).toEqual(expectedFormattedCurrencyAndAmount);
    });

    it('gets the formatted the current and amount string with 2 decimal places when the amount has no decimal places', () => {
      // Arrange
      const currencyAndAmount: CurrencyAndAmount = {
        currency: 'GBP',
        amount: 1234567,
      };

      const expectedFormattedCurrencyAndAmount = 'GBP 1,234,567.00';

      // Act
      const formattedCurrencyAndAmount = getFormattedCurrencyAndAmount(currencyAndAmount);

      // Assert
      expect(formattedCurrencyAndAmount).toEqual(expectedFormattedCurrencyAndAmount);
    });
  });

  describe('isCurrencyValid', () => {
    it.each(Object.values(CURRENCY))('should return true when currency is "%s"', (currency) => {
      // Act
      const result = isCurrencyValid(currency);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when currency is not a valid CURRENCY enum value', () => {
      // Arrange
      const invalidCurrency = 'INVALID';

      // Act
      const result = isCurrencyValid(invalidCurrency);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when currency is undefined', () => {
      // Arrange
      const undefinedCurrency = undefined;

      // Act
      const result = isCurrencyValid(undefinedCurrency);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when currency is an empty string', () => {
      // Arrange
      const emptyCurrency = '';

      // Act
      const result = isCurrencyValid(emptyCurrency);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('formatCurrencyUpperCase', () => {
    it('should convert currency to uppercase', () => {
      // Arrange
      const currency = CURRENCY.GBP.toLowerCase();

      // Act
      const formattedCurrency = formatCurrencyUpperCase(currency);

      // Assert
      expect(formattedCurrency).toBe(CURRENCY.GBP);
    });

    it('should return the same currency if already in uppercase', () => {
      // Arrange
      const currency = CURRENCY.USD;

      // Act
      const formattedCurrency = formatCurrencyUpperCase(currency);

      // Assert
      expect(formattedCurrency).toBe(currency);
    });
  });
});
