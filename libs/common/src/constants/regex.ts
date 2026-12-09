import { FEE_RECORD_STATUS } from './fee-record-status';
import { KEYING_SHEET_ROW_STATUS } from './keying-sheet-row-status';

const COMMA_SEPARATED_IDS_GROUP = `(?<commaSeparatedIds>(\\d+,?)+)`;
const FEE_RECORD_STATUS_GROUP = `(?<status>${Object.values(FEE_RECORD_STATUS).join('|')})`;
const KEYING_SHEET_ROW_STATUS_GROUP = `(?<status>${Object.values(KEYING_SHEET_ROW_STATUS).join('|')})`;

/**
 * Regular expressions used throughout the application.
 */
export const REGEX = {
  /**
   * Captures comma-separated fee record IDs, such as `1,27,314`.
   */
  COMMA_SEPARATED_IDS: new RegExp(COMMA_SEPARATED_IDS_GROUP),

  /**
   * Captures the complete fee record status at the end of a checkbox ID.
   * For example, `status-TO_DO_AMENDED` captures `TO_DO_AMENDED`.
   */
  FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID: new RegExp(`status-${FEE_RECORD_STATUS_GROUP}$`),

  /**
   * Matches a premium payments checkbox ID and captures its IDs, currency and status.
   * For example, `feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO`.
   * @param currencyGroup - Named currency capture group.
   * @returns A regex matching the complete checkbox ID.
   */
  PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID: (currencyGroup: string): RegExp =>
    new RegExp(`feeRecordIds-${COMMA_SEPARATED_IDS_GROUP}-reportedPaymentsCurrency-${currencyGroup}-status-${FEE_RECORD_STATUS_GROUP}$`),

  /**
   * Captures a fee record ID in an edit payments checkbox ID, such as `feeRecordId-7`.
   */
  EDIT_PAYMENTS_TABLE_CHECKBOX_ID: /feeRecordId-(?<id>\d+)/,

  /**
   * Captures a four- to ten-digit premium payments facility ID in a query string.
   */
  PREMIUM_PAYMENTS_FACILITY_ID_QUERY: /premiumPaymentsFacilityId=(?<premiumPaymentsFacilityId>\d{4,10})/,

  /**
   * Captures the fee record ID and status in a keying sheet checkbox ID.
   */
  KEYING_SHEET_ROW_CHECKBOX_ID: new RegExp(`feeRecordId-(?<id>\\d+,?)-status-${KEYING_SHEET_ROW_STATUS_GROUP}`),

  /**
   * ISO Date-Time Stamp with timezone offset.
   *
   * Format: yyyy-MM-ddTHH:mm:ss.SSS ±HH:MM
   * - Date part: 4-digit year, 2-digit month, 2-digit day
   * - Time part: 2-digit hour, minute, second, 3-digit millisecond
   * - Timezone: Plus or minus sign followed by HH:MM offset
   *
   * Examples:
   * - `2024-05-17T15:35:32.496 +00:00` ✓
   * - `2024-12-01T00:00:00.000 +05:30` ✓
   * - `2024-05-17T15:35:32 +00:00` ✗ (missing milliseconds)
   * - `2024-5-17T15:35:32.496 +00:00` ✗ (single-digit month)
   */
  ISO_DATE_TIME_STAMP: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3} [+-]\d{2}:\d{2}$/,

  /**
   * ISO Month format.
   *
   * Format: yyyy-MM
   * - 4-digit year followed by 2-digit month
   *
   * Examples:
   * - `2024-05` ✓
   * - `2024-12` ✓
   * - `2024-5` ✗ (single-digit month)
   * - `24-05` ✗ (2-digit year)
   */
  ISO_MONTH: /^\d{4}-\d{2}$/,

  /**
   * ISO Year format.
   *
   * Format: yyyy
   * - 4-digit year
   *
   * Examples:
   * - `2024` ✓
   * - `2000` ✓
   * - `24` ✗ (2-digit year)
   * - `20240` ✗ (5-digit year)
   */
  ISO_YEAR: /^\d{4}$/,

  /**
   * Matches a space, slash or hyphen separating date search components.
   *
   * Examples: `06/07/2023`, `06-07-2023` and `06 07 2023` can be split on these separators.
   */
  DATE_SEARCH_SEPARATOR: /[ /-]/,

  /**
   * Matches exactly the specified number of ASCII digits.
   *
   * Examples: `007` matches with 3 digits; `07` does not.
   *
   * @param digits - Number of digits to match.
   * @returns Compiled digit pattern.
   */
  EXACT_DIGITS: (digits: number): RegExp => new RegExp(`^[0-9]{${digits}}$`),

  /**
   * Matches a password containing an ASCII lowercase letter.
   */
  PASSWORD_LOWERCASE: /[a-z]+/,

  /**
   * Matches a password containing an ASCII uppercase letter.
   */
  PASSWORD_UPPERCASE: /[A-Z]+/,

  /**
   * Matches a password containing a digit.
   */
  PASSWORD_DIGIT: /[\d]+/,

  /**
   * Matches a password containing a character other than an ASCII letter or digit.
   */
  PASSWORD_SPECIAL_CHARACTER: /[^a-zA-Z0-9]+/,

  /**
   * Matches a number with up to six decimal places, including an empty string or a decimal point.
   */
  CONVERSION_RATE_UP_TO_SIX_DECIMALS: /^[0-9]*(\.{0,1}[0-9]{0,6})$/,

  /**
   * Matches an exactly ten-digit UKEF ID.
   */
  UKEF_ID: /^\d{10}$/,

  /**
   * Matches an exactly eight-digit party URN.
   */
  PARTY_URN: /^\d{8}$/,

  /**
   * Matches a date in `dd MMM yyyy` format, such as `01 Jan 2024`.
   */
  DAY_MONTH_NAME_YEAR: /^(\d{2})[ ](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[ ](\d{4})$/,

  /**
   * One or more digits, including for date years and numeric identifiers.
   *
   * Examples: `2024` matches; `20a4` does not.
   */
  DATE_YEAR_DIGITS: /^\d+$/,

  /**
   * Matches a complete UKEF facility ID of 8 to 10 digits.
   *
   * Examples: `12345678` matches; `1234567` does not.
   */
  UKEF_FACILITY_ID: /^\d{8,10}$/,

  /**
   * Matches an exchange rate with an optional fractional part.
   *
   * Examples: `1` and `1.25` match; `1.` does not.
   */
  EXCHANGE_RATE: /^\d+(\.\d+)?$/,

  /**
   * Matches a partial UKEF facility ID of 4 to 10 digits.
   *
   * Examples: `1234` matches; `123` does not.
   */
  UKEF_PARTIAL_FACILITY_ID: /^\d{4,10}$/,

  /**
   * Date month from 1 to 12, optionally prefixed with a zero.
   *
   * Examples: `1` and `09` match; `00` and `13` do not.
   */
  DATE_MONTH: /^([1-9]|1[012]|0[1-9])$/,

  /**
   * Date day from 1 to 31, optionally prefixed with a zero.
   *
   * Examples: `1` and `31` match; `00` and `32` do not.
   */
  DATE_DAY: /^(3[01]|[12][0-9]|[1-9]|0[1-9])$/,

  /**
   * Eight-character UK company registration number with a two-character prefix.
   *
   * Examples: `12345678` and `SC123456` match; `123` does not.
   */
  COMPANY_REGISTRATION_NUMBER: /^(([A-Z]{2}|[A-Z]\d{1}|\d{2})(\d{6}|\d{5}[A-Z]))$/,

  /**
   * MongoDB ObjectId represented by 24 hexadecimal characters.
   *
   * Examples: `507f1f77bcf86cd799439011` matches; `not-an-id` does not.
   */
  MONGO_ID: /^[0-9a-fA-F]{24}$/,

  /**
   * HTML-encoded ampersands to decode in sanitised text.
   *
   * Example: `A &amp; B` becomes `A & B`.
   */
  HTML_ENCODED_AMPERSAND: /&amp;/g,

  /**
   * ISO Basic Timezone Offset format for normalization.
   *
   * Converts basic ISO format (±HHMM) to extended format (±HH:MM).
   * Captures: group 1 = ±HH, group 2 = MM
   *
   * Examples:
   * - `+0100` → `+01:00` ✓ (replace('$1:$2'))
   * - `-0530` → `-05:30` ✓
   * - `+00:00` ✗ (already extended format)
   */
  ISO_BASIC_TIMEZONE_OFFSET: /([+-]\d{2})(\d{2})$/,

  /**
   * Currency Number with optional decimal places.
   *
   * Format: Integer with optional decimal part (1-2 places)
   * - Integer part: one or more digits
   * - Decimal part: optional dot followed by 1-2 digits
   *
   * Examples:
   * - `1000` ✓
   * - `50.5` ✓
   * - `50.52` ✓
   * - `0.5` ✓
   * - `50.123` ✗ (3 decimal places)
   * - `abc` ✗ (non-numeric)
   */
  CURRENCY_NUMBER: /^\d+(\.\d{1,2})?$/,

  /**
   * Log Injection Prevention - Sanitise user IDs.
   *
   * Removes all non-word characters except hyphens and underscores.
   * Preserves: alphanumerics (a-z, A-Z, 0-9), underscore (_), hyphen (-)
   * Removes: newlines, punctuation, special characters, spaces
   *
   * Examples:
   * - `user123` → `user123` ✓
   * - `user-123_test` → `user-123_test` ✓
   * - `user123\n!@#$` → `user123` ✓ (removes all non-word)
   * - `user 123` → `user123` ✓ (removes spaces)
   */
  NEW_LINE_AND_PUNCTUATION: /[^\w-]/g,

  /**
   * Markdown Link format for conversion to HTML.
   *
   * Format: [text](url)
   * - Captures group 1: non-empty link text without closing brackets
   * - Captures group 2: non-empty URL without closing parentheses
   *
   * Examples:
   * - `[Click here](/path/file.pdf)` → groups: 1="Click here", 2="/path/file.pdf" ✓
   * - `[note] then [download](/file)` → groups: 1="download", 2="/file" ✓
   * - `[link]` ✗ (missing parentheses)
   * - `(url)` ✗ (missing brackets)
   */
  MARKDOWN_LINK: /\[([^\]]+)\]\(([^)]+)\)/g,

  /**
   * HTML Tag removal.
   *
   * Matches opening, closing, and self-closing HTML tags.
   * - Opening tags: `<tag>`, `<tag attr="value">`
   * - Closing tags: `</tag>`
   * - Self-closing: `<br/>`, `<img src="..."/>`
   *
   * Examples:
   * - `<div>` ✓
   * - `</div>` ✓
   * - `<br/>` ✓
   * - `<a href='#'>link</a>` ✓
   * - `plain text` ✗ (no tags)
   */
  HTML_TAG: /<[^>]*>/g,

  /**
   * Accented Character diacritics - for removal after NFD normalization.
   *
   * Matches combining diacritical marks (accents, tildes, etc.) in Unicode range U+0300–U+036F.
   * Note: Must be used AFTER `string.normalize('NFD')` to separate base characters from accents.
   *
   * Examples:
   * - `café`.normalize('NFD').replace(regex, '') → `cafe` ✓
   * - `naïve`.normalize('NFD').replace(regex, '') → `naive` ✓
   * - `café` without NFD → no match (combining marks not separated)
   */
  ACCENTED_CHARACTERS: /[\u0300-\u036f]/g,

  /**
   * Replaces consecutive non-alphanumeric characters, including spaces.
   *
   * Preserves ASCII letters and digits; replaces each consecutive run once.
   *
   * Examples:
   * - `test_name-123` with replace=' ' → `test name 123`
   * - `test!@#` with replace=' ' → `test `
   * - `test 123` with replace='_' → `test_123`
   */
  NON_ALPHANUMERIC: /[^a-zA-Z0-9]+/g,

  /**
   * Ampersand character replacement.
   *
   * Matches single ampersand (&) for replacement with 'and'.
   * Used for SharePoint filename compatibility.
   *
   * Examples:
   * - `A & B` → `A and B` ✓
   * - `Supplier&Partner` → `SupplierandPartner` ✓
   * - `double && sign` → `double andand sign` ✓
   */
  AMPERSAND: /&/g,

  /**
   * SharePoint Reserved Filenames and forbidden patterns.
   *
   * Matches reserved Windows/SharePoint names that cannot be used as filenames:
   * - Virtual directories: `_vti_cnf`, `_vti_txt`
   * - Lock files: `.lock`
   * - Hidden system: `desktop.ini`
   * - Reserved DOS names: `CON`, `PRN`, `AUX`, `NUL`, `COM0-9`, `LPT0-9`
   * Case-insensitive matching.
   *
   * Examples:
   * - `_vti_cnf` → match ✓
   * - `desktop.ini` → match ✓
   * - `CON` → match ✓
   * - `COM5` → match ✓
   * - `myfile.txt` → no match ✓
   */
  SHAREPOINT_RESERVED_NAMES: /(^_vti_.*|\.lock|CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9]|desktop\.ini)/gi,

  /**
   * Monetary Value with optional thousands separators.
   *
   * Format: Integer with optional comma separators and decimal part (0-2 places)
   * - Thousands grouping: commas every 3 digits from right
   * - Decimal part: optional dot followed by 1-2 digits
   *
   * Examples:
   * - `100` ✓
   * - `100.23` ✓
   * - `10,234.56` ✓
   * - `1,234,567.89` ✓
   * - `1,00.00` ✗ (incorrect separator placement)
   * - `100.000` ✗ (3 decimal places)
   */
  MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS: /^(\d{1,3}(,\d{3})*|\d+)(\.\d{1,2})?$/,

  /**
   * Compiles a currency capture group for matching currency codes.
   *
   * For example, `(?<currency>GBP|USD)` matches `GBP` with currency group `GBP`.
   *
   * @param group - Currency capture group pattern.
   * @returns Compiled currency pattern.
   */
  CURRENCY: (group: string): RegExp => new RegExp(group),

  /**
   * Matches leading and trailing runs of the replacement pattern.
   *
   * For example, a space pattern removes leading and trailing spaces from ` name `.
   *
   * @param replacement - Replacement pattern used when sanitising a string.
   * @returns Global regex for trimming the replacement pattern.
   */
  TRIM_REPLACEMENT: (replacement: string): RegExp => new RegExp(`(^${replacement}+|${replacement}+$)`, 'g'),

  /**
   * UKEF Email domain pattern function.
   *
   * Returns regex pattern to match emails in a specific domain.
   * Pattern matches: `@domain$`
   *
   * Examples:
   * - Pattern for 'ukexportfinance.gov.uk':
   *   - `maker1@ukexportfinance.gov.uk` ✓
   *   - `admin@other.gov.uk` ✗
   *   - `maker1@ukef.gov.uk` ✗ (wrong domain)
   *
   * @param domain - Email domain to validate (e.g., 'ukexportfinance.gov.uk')
   * @returns Regex pattern string for domain validation
   */
  UKEF_EMAIL_PATTERN: (domain: string): string => `@${domain}$`,

  /**
   * Compiles the domain pattern for UKEF email validation.
   *
   * For example, `@ukexportfinance.gov.uk` matches the end of a UKEF email.
   *
   * @param domain - Email domain to validate.
   * @returns Compiled domain pattern.
   */
  UKEF_EMAIL_DOMAIN: (domain: string): RegExp => new RegExp(REGEX.UKEF_EMAIL_PATTERN(domain)),

  /**
   * Regular expression for formatting a 32-character hexadecimal string as a GUID.
   * Captures groups of 8-4-4-4-12 characters for replacement with hyphens.
   */
  GUID_FORMAT: /(.{8})(.{4})(.{4})(.{4})(.{12})/,

  /**
   * Regular expression for matching HTML special characters that need to be escaped.
   * Matches &, <, >, ", and ' characters.
   */
  HTML_SPECIAL_CHARACTERS: /[&<>"']/g,
};

export const CURRENCY_NUMBER_REGEX = REGEX.CURRENCY_NUMBER;
export const MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS_REGEX = REGEX.MONETARY_VALUE_WITH_OPTIONAL_THOUSANDS_SEPARATORS;
export const NEW_LINE_AND_PUNCTUATION_REGEX = REGEX.NEW_LINE_AND_PUNCTUATION;
