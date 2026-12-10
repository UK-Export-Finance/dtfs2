import escapeStringRegexp from 'escape-string-regexp';
import { REGEX } from '@ukef/dtfs2-common';

/**
 * Get escaped regex from string
 * Returns a regex expression of a string with escaped special characters
 * @param string string to escape
 * @returns regex expression of a string with escaped special characters
 * @example
 * ```
 * getEscapedRegexFromString('test*');
 * //=> /^test\*$/i
 * ```
 */
export const getEscapedRegexFromString = (string: string) => REGEX.CASE_INSENSITIVE_EXACT_PATTERN(escapeStringRegexp(string));
