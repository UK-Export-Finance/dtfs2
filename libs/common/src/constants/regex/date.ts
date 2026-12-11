/**
 * Matches an ISO month string in the format `yyyy-MM`.
 *
 * Examples:
 * - `2024-01` (January 2024)
 * - `2024-12` (December 2024)
 *
 * Does not match:
 * - `2024-1` (month not zero-padded)
 * - `24-01` (year not 4 digits)
 */
export const ISO_MONTH = /^\d{4}-\d{2}$/;

/**
 * Matches an ISO year string in the format `yyyy`.
 *
 * Examples:
 * - `2024` (4-digit year)
 *
 * Does not match:
 * - `24` (fewer than 4 digits)
 * - `20245` (more than 4 digits)
 */
export const ISO_YEAR = /^\d{4}$/;

/**
 * Matches an ISO datetime stamp in the format `yyyy-MM-ddTHH:mm:ss.sss +HH:mm`.
 * ISO datetimes throughout the codebase vary due to mixed implementation;
 * this regex complies with what `getNowAsUtcISOString` returns.
 *
 * Examples:
 * - `2024-01-15T14:30:45.123 +00:00` (space before the UTC offset)
 * - `2024-01-15T14:30:45.123 -05:00` (negative UTC offset)
 *
 * Does not match:
 * - `2024-01-15T14:30:45.123+00:00` (missing space before the UTC offset)
 */
export const ISO_DATE_TIME_STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3} [+-]\d{2}:\d{2}$/;

/**
 * Matches a basic timezone offset at the end of a timestamp, such as `+0530` or `-0230`.
 * Captures the signed hours and minutes separately for conversion to extended form.
 * Does not match an extended offset such as `+05:30`.
 */
export const ISO_BASIC_TIMEZONE_OFFSET = /([+-]\d{2})(\d{2})$/;

/**
 * Matches a space, slash or hyphen separating date search components, as in `06/07/2023`.
 */
export const DATE_SEARCH_SEPARATOR = /[ /-]/;

/**
 * Matches one or more digits, such as `2024`, but not `20a4`.
 */
export const DATE_YEAR_DIGITS = /^\d+$/;

/**
 * Matches months from 1 to 12 with an optional leading zero, but not `00` or `13`.
 */
export const DATE_MONTH = /^([1-9]|1[012]|0[1-9])$/;

/**
 * Matches days from 1 to 31 with an optional leading zero, but not `00` or `32`.
 */
export const DATE_DAY = /^(3[01]|[12][0-9]|[1-9]|0[1-9])$/;

/**
 * Matches a report period in a filename, ignoring case.
 *
 * Examples: `(January|Jan|01)[-_]2024` matches `jan-2024`.
 *
 * @param month - Pattern for the report month.
 * @param separator - Pattern separating month and year.
 * @param year - Report year.
 * @returns Case-insensitive report-period pattern.
 */
export const REPORT_PERIOD_IN_FILENAME = (month: string, separator: string, year: string): RegExp => new RegExp([month, year].join(separator), 'i');

/**
 * Matches a leading single digit and hyphen in a report period.
 *
 * Examples: `3-2024` matches `3-`; `12-2024` does not.
 */
export const REPORT_PERIOD_SINGLE_DIGIT_MONTH = /^(\d{1}-)/;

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
export const DAY_MONTH_NAME_YEAR = /^(\d{2})[ ](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[ ](\d{4})$/;

/**
 * Matches a dashboard date with one or two digits, three word characters and four digits.
 * The pattern is not anchored, so it can match within a longer string.
 *
 * Examples:
 * - `2 Jan 2024` → match ✓
 * - `2 January 2024` → no match ✗
 */
export const DASHBOARD_SHORT_DATE = /\d?\d \w\w\w \d\d\d\d/;
