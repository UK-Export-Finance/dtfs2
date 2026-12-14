/**
 * Matches a Markdown-style link `[text](url)` and captures the link text and URL.
 * Used to convert Markdown links to GOV.UK-compliant HTML hyperlinks.
 *
 * Examples:
 * - `[GOV.UK](https://gov.uk)` → `<a href='https://gov.uk' class='govuk-link'>GOV.UK</a>`
 *
 * Does not match:
 * - `GOV.UK (https://gov.uk)` (missing square brackets)
 */
export const MARKDOWN_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

/**
 * Matches every HTML entity `&amp;` in a string.
 * Used to decode the entity back to a literal ampersand.
 *
 * Examples:
 * - `A&amp;B` → `A&B` (decoding the entity)
 *
 * Does not match:
 * - `A&B` (already a literal ampersand)
 */
export const HTML_ENCODED_AMPERSAND = /&amp;/g;

/**
 * Matches HTML-sensitive characters that need escaping in text or quoted attributes.
 *
 * Examples:
 * - `A & B` → match `&`
 * - `<div>` → matches `<` and `>`
 * - `"quoted"` → matches both `"` characters
 *
 * Does not match:
 * - `plain text`
 */
export const HTML_SPECIAL_CHARACTERS = /[&<>"']/g;

/**
 * Matches any HTML opening or closing tag.
 * Used to strip HTML markup from a string, leaving only the text content.
 *
 * Examples:
 * - `<div>Hello <b>World</b></div>` → `Hello World` (tags removed)
 *
 * Does not match:
 * - `Hello World` (no tags present)
 */
export const HTML_TAG = /<[^>]*>/g;

/**
 * HTTP localhost URL prefix.
 *
 * Matches `http://localhost:` followed by zero or more digits, anywhere in a string.
 *
 * Examples:
 * - `http://localhost:7071/path` → match `http://localhost:7071` ✓
 * - `https://localhost:7071` → no match ✗
 */
export const HTTP_LOCALHOST_URL_PREFIX = /http:\/\/localhost:[\d]*/;

/**
 * Matches a mailto URL prefix at the start of a string.
 *
 * Examples:
 * - `mailto:help@example.com` → match ✓
 * - `https://example.com` → no match ✗
 */
export const MAILTO_PREFIX = /^mailto:/;
