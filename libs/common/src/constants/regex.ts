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
   * Comma-separated fee record IDs.
   *
   * Captures one or more digits with optional commas in the `commaSeparatedIds` group.
   * The pattern is not anchored and can match part of a string.
   *
   * Examples:
   * - `1,27,314` → group `1,27,314` ✓
   * - `7,` → group `7,` ✓
   * - `abc` → no match ✗
   */
  COMMA_SEPARATED_IDS: new RegExp(COMMA_SEPARATED_IDS_GROUP),

  /**
   * Fee record status in a checkbox ID.
   *
   * Captures a known status in the `status` group after `status-`, anchored at the end.
   *
   * Examples:
   * - `status-TO_DO` → group `TO_DO` ✓
   * - `status-TO_DO_AMENDED` → group `TO_DO_AMENDED` ✓
   * - `status-TO_DO_EXTRA` → no match ✗
   */
  FEE_RECORD_STATUS_WITHIN_CHECKBOX_ID: new RegExp(`status-${FEE_RECORD_STATUS_GROUP}$`),

  /**
   * Premium payments checkbox ID.
   *
   * Matches fee record IDs, a currency and a known status, anchored at the end.
   * Captures the IDs, currency and status in named groups; the pattern is not anchored at the start.
   * The examples use a currency group matching `GBP`.
   *
   * Examples:
   * - `feeRecordIds-1,2-reportedPaymentsCurrency-GBP-status-TO_DO` → match ✓
   * - `feeRecordIds-1-reportedPaymentsCurrency-GBP-status-UNKNOWN` → no match ✗
   *
   * @param currencyGroup - Named currency capture group.
   * @returns A regex matching the checkbox ID at the end of a string.
   */
  PREMIUM_PAYMENTS_TABLE_CHECKBOX_ID: (currencyGroup: string): RegExp =>
    new RegExp(`feeRecordIds-${COMMA_SEPARATED_IDS_GROUP}-reportedPaymentsCurrency-${currencyGroup}-status-${FEE_RECORD_STATUS_GROUP}$`),

  /**
   * Edit payments checkbox ID.
   *
   * Captures one or more digits after `feeRecordId-` in the `id` group.
   * The pattern is not anchored and can match part of a string.
   *
   * Examples:
   * - `feeRecordId-7` → group `7` ✓
   * - `feeRecordId-123` → group `123` ✓
   * - `feeRecordId-abc` → no match ✗
   */
  EDIT_PAYMENTS_TABLE_CHECKBOX_ID: /feeRecordId-(?<id>\d+)/,

  /**
   * Premium payments facility ID query parameter.
   *
   * Captures four to ten digits in the `premiumPaymentsFacilityId` group.
   * The pattern is not anchored; a longer digit sequence matches its first ten digits.
   *
   * Examples:
   * - `premiumPaymentsFacilityId=1234` → group `1234` ✓
   * - `premiumPaymentsFacilityId=123` → no match ✗
   */
  PREMIUM_PAYMENTS_FACILITY_ID_QUERY: /premiumPaymentsFacilityId=(?<premiumPaymentsFacilityId>\d{4,10})/,

  /**
   * Keying sheet checkbox ID.
   *
   * Captures one or more digits, optionally followed by a comma, in the `id` group and a known
   * status in the `status` group. The pattern is not anchored.
   *
   * Examples:
   * - `feeRecordId-7-status-DONE` → groups `7` and `DONE` ✓
   * - `feeRecordId-12-status-DONE` → groups `12` and `DONE` ✓
   * - `feeRecordId-7-status-UNKNOWN` → no match ✗
   */
  KEYING_SHEET_ROW_CHECKBOX_ID: new RegExp(`feeRecordId-(?<id>\\d+,?)-status-${KEYING_SHEET_ROW_STATUS_GROUP}`),

  /**
   * ISO Date-Time Stamp with timezone offset.
   *
   * Format: yyyy-MM-ddTHH:mm:ss.SSS ±HH:MM
   * - Date part: 4-digit year, 2-digit month, 2-digit day
   * - Time part: 2-digit hour, minute, second, 3-digit millisecond
   * - Timezone: Plus or minus sign followed by HH:MM offset
   * - Checks the format only, not the ranges of date, time or offset components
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
   * - Checks the format only, not whether the month is in range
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
   * Date search separator.
   *
   * Matches one space, slash or hyphen used between date search components.
   *
   * Examples:
   * - `/` → match ✓
   * - `-` → match ✓
   * - ` ` → match ✓
   * - `:` → no match ✗
   */
  DATE_SEARCH_SEPARATOR: /[ /-]/,

  /**
   * Exact digit count.
   *
   * Matches exactly the specified number of ASCII digits, anchored at both ends.
   * The examples use 3 digits.
   *
   * Examples:
   * - `007` → match ✓
   * - `07` → no match ✗
   * - `00a` → no match ✗
   *
   * @param digits - Number of digits to match.
   * @returns Compiled digit pattern.
   */
  EXACT_DIGITS: (digits: number): RegExp => new RegExp(`^[0-9]{${digits}}$`),

  /**
   * Lowercase password character.
   *
   * Matches one or more consecutive ASCII lowercase letters anywhere in a password.
   *
   * Examples:
   * - `Pass123!` → match ✓
   * - `PASS123!` → no match ✗
   */
  PASSWORD_LOWERCASE: /[a-z]+/,

  /**
   * Uppercase password character.
   *
   * Matches one or more consecutive ASCII uppercase letters anywhere in a password.
   *
   * Examples:
   * - `Pass123!` → match ✓
   * - `pass123!` → no match ✗
   */
  PASSWORD_UPPERCASE: /[A-Z]+/,

  /**
   * Numeric password character.
   *
   * Matches one or more consecutive digits anywhere in a password.
   *
   * Examples:
   * - `Pass123!` → match ✓
   * - `Password!` → no match ✗
   */
  PASSWORD_DIGIT: /[\d]+/,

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
  PASSWORD_SPECIAL_CHARACTER: /[^a-zA-Z0-9]+/,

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
  CONVERSION_RATE_UP_TO_SIX_DECIMALS: /^[0-9]*(\.{0,1}[0-9]{0,6})$/,

  /**
   * UKEF ID.
   *
   * Matches exactly ten digits, anchored at both ends.
   *
   * Examples:
   * - `1234567890` → match ✓
   * - `123456789` → no match ✗
   */
  UKEF_ID: /^\d{10}$/,

  /**
   * Party URN.
   *
   * Matches exactly eight digits, anchored at both ends.
   *
   * Examples:
   * - `12345678` → match ✓
   * - `1234567` → no match ✗
   */
  PARTY_URN: /^\d{8}$/,

  /**
   * Date with an abbreviated English month.
   *
   * Matches the `dd MMM yyyy` format; it does not validate the calendar date.
   *
   * Examples:
   * - `01 Jan 2024` → match ✓
   * - `1 Jan 2024` → no match ✗
   * - `01 January 2024` → no match ✗
   */
  DAY_MONTH_NAME_YEAR: /^(\d{2})[ ](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[ ](\d{4})$/,

  /**
   * Date year digits.
   *
   * Matches one or more digits, including for date years and numeric identifiers.
   *
   * Examples:
   * - `2024` → match ✓
   * - `20a4` → no match ✗
   */
  DATE_YEAR_DIGITS: /^\d+$/,

  /**
   * Complete UKEF facility ID.
   *
   * Matches a complete UKEF facility ID of 8 to 10 digits.
   *
   * Examples:
   * - `12345678` → match ✓
   * - `1234567` → no match ✗
   */
  UKEF_FACILITY_ID: /^\d{8,10}$/,

  /**
   * Exchange rate.
   *
   * Matches digits with an optional decimal point followed by one or more digits.
   *
   * Examples:
   * - `1` → match ✓
   * - `1.25` → match ✓
   * - `1.` → no match ✗
   */
  EXCHANGE_RATE: /^\d+(\.\d+)?$/,

  /**
   * Partial UKEF facility ID.
   *
   * Matches a partial UKEF facility ID of 4 to 10 digits.
   *
   * Examples:
   * - `1234` → match ✓
   * - `123` → no match ✗
   */
  UKEF_PARTIAL_FACILITY_ID: /^\d{4,10}$/,

  /**
   * Date month.
   *
   * Matches a month from 1 to 12, optionally prefixed with a zero.
   *
   * Examples:
   * - `1` → match ✓
   * - `09` → match ✓
   * - `00` → no match ✗
   * - `13` → no match ✗
   */
  DATE_MONTH: /^([1-9]|1[012]|0[1-9])$/,

  /**
   * Date day.
   *
   * Matches a day from 1 to 31, optionally prefixed with a zero.
   *
   * Examples:
   * - `1` → match ✓
   * - `31` → match ✓
   * - `00` → no match ✗
   * - `32` → no match ✗
   */
  DATE_DAY: /^(3[01]|[12][0-9]|[1-9]|0[1-9])$/,

  /**
   * UK company registration number.
   *
   * Matches an eight-character number with a two-character prefix of two letters,
   * a letter and digit, or two digits, followed by six digits or five digits and a letter.
   * Letters must be uppercase.
   *
   * Examples:
   * - `12345678` → match ✓
   * - `SC123456` → match ✓
   * - `123` → no match ✗
   */
  COMPANY_REGISTRATION_NUMBER: /^(([A-Z]{2}|[A-Z]\d{1}|\d{2})(\d{6}|\d{5}[A-Z]))$/,

  /**
   * MongoDB ObjectId.
   *
   * Matches an ObjectId represented by 24 hexadecimal characters, in either case.
   *
   * Examples:
   * - `507f1f77bcf86cd799439011` → match ✓
   * - `not-an-id` → no match ✗
   */
  MONGO_ID: /^[0-9a-fA-F]{24}$/,

  /**
   * HTML-encoded ampersand.
   *
   * Matches every `&amp;` in sanitised text for decoding.
   *
   * Examples:
   * - `A &amp; B` → match `&amp;` ✓
   * - `A & B` → no match ✗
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
   * - `user-123_test` → no match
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
   * Non-alphanumeric characters.
   *
   * Matches consecutive runs of characters other than ASCII letters and digits,
   * including spaces, for replacement.
   *
   * Examples:
   * - `test_name-123` with replace=' ' → `test name 123`
   * - `test!@#` with replace=' ' → `test `
   * - `test 123` with replace='_' → `test_123`
   * - `test123` → no match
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
   * - `Supplier` → no match ✗
   */
  AMPERSAND: /&/g,

  /**
   * SharePoint Reserved Filenames and forbidden patterns.
   *
   * Matches reserved Windows/SharePoint names and forbidden substrings:
   * - Virtual directories: `_vti_cnf`, `_vti_txt`
   * - Lock files: `.lock`
   * - Hidden system: `desktop.ini`
   * - Reserved DOS names: `CON`, `PRN`, `AUX`, `NUL`, `COM0-9`, `LPT0-9`
   * Matching is case-insensitive and only `_vti_` is anchored to the start.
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
   * Currency capture group.
   *
   * Compiles the supplied pattern for matching currency codes.
   * The examples use `(?<currency>GBP|USD)`.
   *
   * Examples:
   * - `GBP` → group `GBP` ✓
   * - `JPY` → no match ✗
   *
   * @param group - Currency capture group pattern.
   * @returns Compiled currency pattern.
   */
  CURRENCY: (group: string): RegExp => new RegExp(group),

  /**
   * Leading and trailing replacement pattern.
   *
   * Matches leading and trailing runs of the supplied replacement pattern globally.
   * The replacement is interpolated as regex syntax rather than escaped.
   * The examples use a space as the replacement pattern.
   *
   * Examples:
   * - ` name ` → matches the leading and trailing spaces ✓
   * - `name` → no match ✗
   *
   * @param replacement - Replacement pattern used when sanitising a string.
   * @returns Global regex for trimming the replacement pattern.
   */
  TRIM_REPLACEMENT: (replacement: string): RegExp => new RegExp(`(^${replacement}+|${replacement}+$)`, 'g'),

  /**
   * UKEF Email domain pattern function.
   *
   * Returns a regex pattern to match emails in a specific domain: `@domain$`.
   * The domain is interpolated as regex syntax rather than escaped.
   * The examples use the domain `ukexportfinance.gov.uk`.
   *
   * Examples:
   * - `maker1@ukexportfinance.gov.uk` → match ✓
   * - `admin@other.gov.uk` → no match ✗
   * - `maker1@ukef.gov.uk` → no match ✗
   *
   * @param domain - Email domain to validate (e.g., 'ukexportfinance.gov.uk')
   * @returns Regex pattern string for domain validation
   */
  UKEF_EMAIL_PATTERN: (domain: string): string => `@${domain}$`,

  /**
   * UKEF email domain.
   *
   * Compiles the domain pattern for UKEF email validation, matching at the end of a string.
   * The domain is interpolated as regex syntax rather than escaped.
   * The examples use the domain `ukexportfinance.gov.uk`.
   *
   * Examples:
   * - `maker@ukexportfinance.gov.uk` → match ✓
   * - `maker@other.gov.uk` → no match ✗
   *
   * @param domain - Email domain to validate.
   * @returns Compiled domain pattern.
   */
  UKEF_EMAIL_DOMAIN: (domain: string): RegExp => new RegExp(REGEX.UKEF_EMAIL_PATTERN(domain)),

  /**
   * GUID formatting.
   *
   * Captures groups of 8-4-4-4-12 characters for replacement with hyphens.
   * The pattern is not anchored and does not check for hexadecimal characters.
   *
   * Examples:
   * - `0123456789abcdef0123456789abcdef` → match ✓
   * - `zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz` → match ✓
   * - `1234` → no match ✗
   */
  GUID_FORMAT: /(.{8})(.{4})(.{4})(.{4})(.{12})/,

  /**
   * HTML special characters.
   *
   * Matches every `&`, `<`, `>`, `"` and `'` character for escaping.
   *
   * Examples:
   * - `A & B` → match `&` ✓
   * - `<div>` → matches `<` and `>` ✓
   * - `plain text` → no match ✗
   */
  HTML_SPECIAL_CHARACTERS: /[&<>"']/g,

  /**
   * UK postcode format.
   *
   * Matches the accepted outward and inward postcode characters, with an optional space.
   *
   * Examples:
   * - `SW1A 1AA` → match ✓
   * - `not a postcode` → no match ✗
   */
  UK_POSTCODE: /^[A-Za-z]{1,2}[0-9Rr][0-9A-Za-z]?\s?[0-9][ABD-HJLNP-UW-Zabd-hjlnp-uw-z]{2}$/,

  /**
   * Industry sector ID.
   *
   * Matches one to eight digits.
   *
   * Examples:
   * - `12345678` → match ✓
   * - `123456789` → no match ✗
   */
  INDUSTRY_SECTOR_ID: /^[0-9]{1,8}$/,

  /**
   * Country code.
   *
   * Matches exactly three uppercase ASCII letters.
   *
   * Examples:
   * - `GBR` → match ✓
   * - `gb` → no match ✗
   */
  COUNTRY_CODE: /^[A-Z]{3}$/,

  /**
   * Fileshare final path component.
   *
   * Matches the final slash and path component, including an optional trailing slash.
   *
   * Examples:
   * - `folder/child/` → match `/child/` ✓
   * - `folder` → no match ✗
   */
  FILESHARE_FINAL_PATH_COMPONENT: /(\/[^/]*)\/?$/,

  /**
   * Filename extension segments.
   *
   * Matches each dot followed by one or more characters other than a dot or slash.
   *
   * Examples:
   * - `file.tar.gz` → matches `.tar` and `.gz` ✓
   * - `filename` → no match ✗
   */
  FILENAME_EXTENSION_SEGMENTS: /\.[^/.]+/g,

  /**
   * Filename extension suffix.
   *
   * Matches the final dot followed by one or more characters other than a dot or slash.
   *
   * Examples:
   * - `file.tar.gz` → match `.gz` ✓
   * - `filename` → no match ✗
   */
  FILENAME_EXTENSION_SUFFIX: /\.[^/.]+$/,

  /**
   * Uploaded file extension.
   *
   * Matches the final dot and any following non-dot characters, including an empty extension.
   *
   * Examples:
   * - `file.pdf` → match `.pdf` ✓
   * - `filename` → no match ✗
   */
  UPLOAD_FILE_EXTENSION: /\.[^.]*$/g,

  /**
   * Comma before three digits.
   *
   * Matches a comma followed by three digits, captured for replacement.
   *
   * Examples:
   * - `1,234` → group `234` ✓
   * - `1,23` → no match ✗
   */
  COMMA_BEFORE_THREE_DIGITS: /,(\d{3})/g,

  /**
   * Invalid application reference characters.
   *
   * Matches characters other than ASCII letters, digits, spaces and `. , : ; ' -`.
   *
   * Examples:
   * - `Reference/1` → match `/` ✓
   * - `Reference-1` → no match ✗
   */
  INVALID_APPLICATION_REFERENCE_CHARACTER: /[^A-Za-z0-9 .,:;'-]/,

  /**
   * HTTP localhost URL prefix.
   *
   * Matches `http://localhost:` followed by zero or more digits, anywhere in a string.
   *
   * Examples:
   * - `http://localhost:7071/path` → match `http://localhost:7071` ✓
   * - `https://localhost:7071` → no match ✗
   */
  HTTP_LOCALHOST_URL_PREFIX: /http:\/\/localhost:[\d]*/,

  /**
   * Case-insensitive exact pattern.
   *
   * Compiles the supplied regex source with start and end anchors and the `i` flag.
   * Callers must escape user-supplied text before passing it in.
   *
   * Examples with source `test\\*`:
   * - `TEST*` → match ✓
   * - `test123` → no match ✗
   *
   * @param pattern - Regex source to match exactly.
   * @returns A case-insensitive regex.
   */
  CASE_INSENSITIVE_EXACT_PATTERN: (pattern: string): RegExp => new RegExp(`^${pattern}$`, 'i'),
};
