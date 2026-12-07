const { HTML_SPECIAL_CHARACTERS_REGEX } = require('@ukef/dtfs2-common');

/**
 * Escapes characters that could be interpreted as HTML markup or attribute
 * delimiters when inserting text into the mock's pages and quoted form fields.
 *
 * @param {string} value - Raw text to render.
 * @returns {string} Text with HTML-sensitive characters replaced by entities.
 */
const escapeHtml = (value) =>
  value.replace(HTML_SPECIAL_CHARACTERS_REGEX, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

module.exports = { escapeHtml };
