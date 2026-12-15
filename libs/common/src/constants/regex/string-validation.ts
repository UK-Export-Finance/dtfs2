/**
 * Matches a whole number or a decimal number with up to 2 decimal places.
 * Used for validating simple currency values without thousand separators.
 *
 * Examples:
 * - `1234` (whole number)
 * - `12.50` (two decimal places)
 * - `0.99` (two decimal places)
 *
 * Does not match:
 * - `12.345` (more than 2 decimal places)
 * - `.99` (doesn't start with a digit)
 * - `12.` (trailing decimal point with no digits)
 */
export const CURRENCY_NUMBER = /^\d+(\.\d{1,2})?$/;

/**
 * Matches a whole or decimal number with optional comma-grouped thousands separators.
 * Allows up to 2 decimal places after the optional thousands groups.
 *
 * Examples:
 * - `1234` (no separators)
 * - `1,234` (single thousands separator)
 * - `1,234.56` (separator with decimal places)
 *
 * Does not match:
 * - `12,34` (incorrect thousands grouping)
 * - `1234,` (trailing comma with no digits)
 */
export const MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS = /^(\d{1,3}(,\d{3})*|\d+)(\.\d{1,2})?$/;

/**
 * Matches a UKEF ID consisting of exactly 10 digits.
 *
 * Examples:
 * - `1234567890` (exactly 10 digits)
 *
 * Does not match:
 * - `123456789` (fewer than 10 digits)
 * - `12345678901` (more than 10 digits)
 */
export const UKEF_ID = /^\d{10}$/;

/**
 * Matches a UK postcode without spaces, such as `SW1A2HQ`.
 * Does not match a postcode containing a space, such as `SW1A 2HQ`.
 */
export const POSTCODE = /^[A-Za-z]{1,2}[0-9Rr][0-9A-Za-z]?[0-9][ABD-HJLNP-UW-Zabd-hjlnp-uw-z]{2}$/;

/**
 * Matches a Companies House number, such as `12345678` or `AB123456`.
 * Does not match `123`.
 */
export const COMPANIES_HOUSE_NUMBER = /^(([A-Z]{2}|[A-Z]\d{1}|\d{2})(\d{5,6}|\d{4,5}[A-Z]))$/;

/**
 * Matches a five-digit industry ID, such as `12345`.
 * Does not match `1234`.
 */
export const INDUSTRY_ID = /^\d{5}$/;

/**
 * Matches an eight-digit party URN, such as `12345678`.
 * Does not match `1234567`.
 */
export const PARTY_URN = /^\d{8}$/;

/**
 * Matches an exporter name without prohibited characters, such as `Example Ltd`.
 * Does not match `Example*Ltd`.
 */
// eslint-disable-next-line no-useless-escape
export const EXPORTER_NAME = /^[^\"*<>?/\\\\|]+$/;

/**
 * Matches a site name without prohibited characters, such as `Example Site`.
 * Does not match `Example, Site`.
 */
// eslint-disable-next-line no-useless-escape
export const SITE_NAME = /^[^,&!@~#$%*:;()+./\\[\]\-]+$/;

/**
 * Factory function that builds a regex pattern string matching an email address
 * ending with the given domain.
 *
 * Examples:
 * - `UKEF_EMAIL_PATTERN('ukexportfinance.gov.uk')` → `@ukexportfinance.gov.uk$`
 *   matches `name@ukexportfinance.gov.uk`
 *
 * Does not match:
 * - `name@other.gov.uk` (different domain)
 *
 * @param domain - The domain to match (e.g., 'ukexportfinance.gov.uk')
 * @returns A regex pattern string for validating emails on the given domain
 */
export const UKEF_EMAIL_PATTERN = (domain: string): string => `@${domain}$`;

/**
 * Matches an eight-character company registration number, such as `12345678` or `SC123456`.
 */
export const COMPANY_REGISTRATION_NUMBER = /^(([A-Z]{2}|[A-Z]\d{1}|\d{2})(\d{6}|\d{5}[A-Z]))$/;

/**
 * Matches a 24-character hexadecimal MongoDB ObjectId, but not a shorter identifier.
 */
export const MONGO_ID = /^[0-9a-fA-F]{24}$/;

/**
 * Matches a full UKEF facility ID of 8 to 10 digits, but not `1234567`.
 */
export const UKEF_FACILITY_ID = /^\d{8,10}$/;

/**
 * Matches a partial UKEF facility ID of 4 to 10 digits, but not `123`.
 */
export const UKEF_PARTIAL_FACILITY_ID = /^\d{4,10}$/;

/**
 * Matches an exchange rate with an optional fractional part, such as `1.25` but not `1.`.
 */
export const EXCHANGE_RATE = /^\d+(\.\d+)?$/;

/**
 * Matches exactly the specified number of digits, such as `007` for a length of three.
 * @param digits - Required number of digits.
 * @returns A regex matching the specified number of digits.
 */
export const EXACT_DIGITS = (digits: number): RegExp => new RegExp(`^[0-9]{${digits}}$`);

/**
 * Matches an email address ending in the given domain.
 * @param domain - Email domain to match.
 * @returns A regex matching the domain at the end of an address.
 */
export const UKEF_EMAIL_DOMAIN = (domain: string): RegExp => new RegExp(UKEF_EMAIL_PATTERN(domain));

/**
 * Lowercase password character.
 *
 * Matches one or more consecutive ASCII lowercase letters anywhere in a password.
 *
 * Examples:
 * - `Pass123!` → match ✓
 * - `PASS123!` → no match ✗
 */
export const PASSWORD_LOWERCASE = /[a-z]+/;

/**
 * Uppercase password character.
 *
 * Matches one or more consecutive ASCII uppercase letters anywhere in a password.
 *
 * Examples:
 * - `Pass123!` → match ✓
 * - `pass123!` → no match ✗
 */
export const PASSWORD_UPPERCASE = /[A-Z]+/;

/**
 * Numeric password character.
 *
 * Matches one or more consecutive digits anywhere in a password.
 *
 * Examples:
 * - `Pass123!` → match ✓
 * - `Password!` → no match ✗
 */
export const PASSWORD_DIGIT = /[\d]+/;

/**
 * Special password character.
 *
 * Matches one or more characters other than ASCII letters or digits anywhere in a password.
 *
 * Examples:
 * - `Pass123!` → match ✓
 * - `Pass123` → no match ✗
 * - `é` → match ✓ (not an ASCII letter)
 */
export const PASSWORD_SPECIAL_CHARACTER = /[^a-zA-Z0-9]+/;

/**
 * Conversion rate with up to six decimal places.
 *
 * Matches zero or more digits and an optional decimal point with up to six digits.
 * The empty string and a standalone decimal point also match.
 *
 * Examples:
 * - `12.345678` → match ✓
 * - `.` → match ✓
 * - `12.3456789` → no match ✗
 * - `-1` → no match ✗
 */
export const CONVERSION_RATE_UP_TO_SIX_DECIMALS = /^[0-9]*(\.{0,1}[0-9]{0,6})$/;

/**
 * UK postcode format.
 *
 * Matches the accepted outward and inward postcode characters, with an optional space.
 *
 * Examples:
 * - `SW1A 1AA` → match ✓
 * - `not a postcode` → no match ✗
 */
export const UK_POSTCODE = /^[A-Za-z]{1,2}[0-9Rr][0-9A-Za-z]?\s?[0-9][ABD-HJLNP-UW-Zabd-hjlnp-uw-z]{2}$/;

/**
 * Industry sector ID.
 *
 * Matches one to eight digits.
 *
 * Examples:
 * - `12345678` → match ✓
 * - `123456789` → no match ✗
 */
export const INDUSTRY_SECTOR_ID = /^[0-9]{1,8}$/;

/**
 * Country code.
 *
 * Matches exactly three uppercase ASCII letters.
 *
 * Examples:
 * - `GBR` → match ✓
 * - `gb` → no match ✗
 */
export const COUNTRY_CODE = /^[A-Z]{3}$/;

/**
 * Invalid application reference characters.
 *
 * Matches characters other than ASCII letters, digits, spaces and `. , : ; ' -`.
 *
 * Examples:
 * - `Reference/1` → match `/` ✓
 * - `Reference-1` → no match ✗
 */
export const INVALID_APPLICATION_REFERENCE_CHARACTER = /[^A-Za-z0-9 .,:;'-]/;

/**
 * Matches an integer with an optional leading minus.
 *
 * Examples:
 * - `12` and `-12` → match ✓
 * - `+12` and `1.2` → no match ✗
 */
export const SIGNED_INTEGER = /^-?\d+$/;

/**
 * Matches zero or more ASCII digits, including an empty string.
 *
 * Examples:
 * - `12` and an empty string → match ✓
 * - `1a` → no match ✗
 */
export const OPTIONAL_DIGITS = /^[0-9]*$/;

/**
 * Matches a single ASCII digit anywhere in a string.
 *
 * Examples:
 * - `a1` → match ✓
 * - `abc` → no match ✗
 */
export const DIGIT = /\d/;

/**
 * Matches a whole-number cover percentage from 1 to 80, without leading zeroes.
 *
 * Examples:
 * - `1` and `80` → match ✓
 * - `01` and `81` → no match ✗
 */
export const COVER_PERCENTAGE_ONE_TO_EIGHTY = /^(?:[1-9]|[1-7][0-9]|80)$/;

/**
 * Matches allowed security detail characters, including whitespace and selected punctuation.
 *
 * Examples:
 * - `Security 1, Ltd.` and an empty string → match ✓
 * - `Security / 1` → no match ✗
 */
export const SECURITY_DETAILS = /^[a-zA-Z\s0-9.,\-!']*$/;
