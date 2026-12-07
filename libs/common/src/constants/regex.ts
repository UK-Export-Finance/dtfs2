/* eslint-disable no-useless-escape */

/**
 * Regular expressions used throughout the application
 */
export const REGEX = {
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
   * Format: Integer with optional decimal part (0-2 places)
   * - Integer part: one or more digits
   * - Decimal part: optional dot followed by 0-2 digits
   *
   * Examples:
   * - `1000` ✓
   * - `50.5` ✓
   * - `50.52` ✓
   * - `0.5` ✓
   * - `50.123` ✗ (3 decimal places)
   * - `abc` ✗ (non-numeric)
   */
  CURRENCY_NUMBER: /^\d+(\.\d{0,2})?$/,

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
   * Format: [text](url) with optional nested content
   * - Captures group 1: link text
   * - Captures group 2: URL path
   *
   * Examples:
   * - `[Click here](/path/file.pdf)` → groups: 1="Click here", 2="/path/file.pdf" ✓
   * - `[Multiple [nested] brackets](/url)` → groups: 1="Multiple [nested", 2="/url" (greedy)
   * - `[link]` ✗ (missing parentheses)
   * - `(url)` ✗ (missing brackets)
   */
  MARKDOWN_LINK: /\[(.*?)\]\((.*?)\)/g,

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
   * Non-Alphanumeric character replacement (preserves spaces).
   *
   * Removes: underscores, hyphens, special characters, punctuation
   * Preserves: alphanumerics (case-insensitive), spaces
   *
   * Examples:
   * - `test_name-123` with replace=' ' → `test name 123` ✓
   * - `test!@#` with replace=' ' → `test   ` ✓
   * - `Test_NAME` with replace=' ' → `Test NAME` ✓
   * - `test 123` → `test 123` ✓ (spaces preserved)
   */
  NON_ALPHANUMERIC: /[^a-z0-9 ]/gi,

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
  SHAREPOINT_RESERVED_NAMES: /(^_vti_|^\.lock$|^desktop\.ini$|^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$)/gi,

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
};
