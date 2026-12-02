export const CURRENCY_NUMBER_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Regular expression for validating currency numbers with optional thousands separators.
 * Matches numbers with optional commas as thousand separators and up to 2 decimal places.
 * Examples: "1234", "1,234", "1,234.56"
 */
export const MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS_REGEX = /^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/;

/**
 * Regular expression for validating a string,
 * that contains only alphanumeric characters, hyphens, and underscores.
 * Examples: "abc123", "abc-123", "abc_123"
 */
export const NEW_LINE_AND_PUNCTUATION_REGEX = /[^a-zA-Z0-9_-]/g;

/**
 * Matches a basic timezone offset at the end of a string, such as +0100 or -0230.
 * The capture groups contain the signed hours and minutes, respectively.
 * This matches the offset suffix only; it does not validate the timestamp.
 */
export const ISO_BASIC_TIMEZONE_OFFSET_REGEX = /([+-]\d{2})(\d{2})$/;
