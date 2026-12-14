/**
 * Matches any character that is not alphanumeric, a hyphen, or an underscore.
 * Used to strip newlines, punctuation, and other special characters from a string.
 *
 * Examples:
 * - `abc 123!` → `abc123` (removes space and punctuation)
 * - `abc-123_def` → `abc-123_def` (hyphens and underscores are preserved)
 *
 * Does not match:
 * - Letters, digits, hyphens, or underscores
 */
export const NEW_LINE_AND_PUNCTUATION = /[^\w-]/g;

/**
 * Matches every ampersand (`&`) character in a string.
 * Used to replace ampersands with a word such as "and".
 *
 * Examples:
 * - `A&B` → `AandB` (replacing `&` with `and`)
 *
 * Does not match:
 * - `AandB` (no ampersand present)
 */
export const AMPERSAND = /&/g;

/**
 * Matches every comma (`,`) character in a string.
 * Used to strip thousands separators from numeric strings before parsing.
 *
 * Examples:
 * - `1,234` → `1234` (removing the thousands separator)
 *
 * Does not match:
 * - `1234` (no comma present)
 */
export const COMMA_SEPARATOR = /,/g;

/**
 * Matches every carriage return + line feed (`\r\n`) sequence in a string.
 * Used to normalise Windows-style line endings to Unix-style line endings.
 *
 * Examples:
 * - `line1\r\nline2` → `line1\nline2` (normalising to `\n`)
 *
 * Does not match:
 * - `line1\nline2` (already uses `\n` only)
 */
export const CRLF_TO_LF = /\r\n/g;

/**
 * Matches SharePoint/Windows reserved filenames and patterns.
 * Covers `_vti_*` prefixes, `.lock` files, and Windows reserved device names
 * (`CON`, `PRN`, `AUX`, `NUL`, `COM0`-`COM9`, `LPT0`-`LPT9`), plus `desktop.ini`.
 * Reference: https://support.microsoft.com/en-us/office/restrictions-and-limitations-in-onedrive-and-sharepoint-64883a5d-228e-48f5-b3d2-eb39e07630fa
 *
 * Examples:
 * - `_vti_bin` → `` (matches the `_vti_` prefix)
 * - `CON` → `` (matches the reserved device name)
 *
 * Does not match:
 * - `report.docx` (not a reserved name)
 */
export const SHAREPOINT_RESERVED_NAMES = /(^_vti_.*|\.lock|CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9]|desktop\.ini)/gi;

/**
 * Matches one or more consecutive characters that are not alphanumeric.
 * Used to replace runs of special characters with a single replacement character.
 *
 * Examples:
 * - `abc@123#def` → `abc-123-def` (replacing special characters with `-`)
 *
 * Does not match:
 * - `abc123def` (no special characters present)
 */
export const NON_ALPHANUMERIC = /[^a-zA-Z0-9]+/g;

/**
 * Matches Unicode combining diacritical marks (U+0300 to U+036F).
 * Used after `String.prototype.normalize('NFD')` to strip accents from characters.
 *
 * Examples:
 * - `café`.normalize('NFD') → `cafe` (accent removed after NFD normalisation)
 *
 * Does not match:
 * - Base Latin characters without combining marks
 */
export const ACCENTED_CHARACTERS = /[\u0300-\u036f]/g;

/**
 * Matches every percentage sign (`%`) character in a string.
 *
 * Examples:
 * - `100%` → `100` (removing the percentage sign)
 *
 * Does not match:
 * - `100` (no percentage sign present)
 */
export const PERCENTAGE_SIGN = /%/g;

/**
 * Matches leading and trailing runs of a replacement pattern.
 * The replacement is interpolated as regex syntax and is not escaped.
 * The quantifier applies to the last regex atom in the replacement.
 * The examples use a space as the replacement pattern.
 *
 * Examples:
 * - ` name ` → `name` (removing leading and trailing spaces)
 *
 * Does not match:
 * - `name` (no leading or trailing spaces)
 *
 * @param replacement - Regex pattern to trim from both ends.
 * @returns A global regex for trimming the replacement pattern.
 */
export const TRIM_REPLACEMENT = (replacement: string): RegExp => new RegExp(`(^${replacement}+|${replacement}+$)`, 'g');

/**
 * Captures 32 characters in groups of 8-4-4-4-12 for GUID formatting.
 * Used with hexadecimal hashes and the replacement `$1-$2-$3-$4-$5`.
 * The pattern is not anchored and does not check whether characters are hexadecimal.
 *
 * Examples:
 * - `0123456789abcdef0123456789abcdef` → `01234567-89ab-cdef-0123-456789abcdef`
 *
 * Does not match:
 * - `1234` (fewer than 32 characters)
 */
export const GUID_FORMAT = /(.{8})(.{4})(.{4})(.{4})(.{12})/;

/**
 * Matches a whitespace character or forward slash.
 *
 * Examples: `a/b c` becomes `a-b-c` when replaced with a hyphen.
 */
export const WHITESPACE_OR_SLASH = /[\s/]/g;

/**
 * Matches a Windows, Unix or classic Mac line ending.
 *
 * Examples: `a\r\nb\nc` becomes `a b c` when replaced with a space.
 */
export const LINE_ENDING = /\r\n|\r|\n/g;

/**
 * Matches individual whitespace characters.
 *
 * Examples: `a\tb\nc` becomes `a b c` when replaced with a space.
 */
export const WHITESPACE = /\s/g;

/**
 * Matches consecutive characters outside printable ASCII.
 *
 * Examples: `a\u0001\u0002b` matches the two control characters as one run.
 */
export const NON_PRINTABLE_ASCII = /[^ -~]+/g;

/**
 * Comma before three digits.
 *
 * Matches a comma followed by three digits, captured for replacement.
 *
 * Examples:
 * - `1,234` → group `234` ✓
 * - `1,23` → no match ✗
 */
export const COMMA_BEFORE_THREE_DIGITS = /,(\d{3})/g;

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
export const CASE_INSENSITIVE_EXACT_PATTERN = (pattern: string): RegExp => new RegExp(`^${pattern}$`, 'i');

/**
 * Matches digits before groups of three digits and a decimal point.
 *
 * Examples:
 * - `1234.56` → matches `1` ✓
 * - `123.45` → no match ✗
 */
export const THOUSANDS_SEPARATOR_POSITION = /\d(?=(\d{3})+\.)/g;
