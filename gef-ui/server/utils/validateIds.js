const validator = require('validator');
const { REGEX } = require('@ukef/dtfs2-common');

/**
 * isValidMongoId
 * Validates that a passed value is a valid mongo id.
 * It must be a hexadecimal string of 24 characters
 * @param {string} value
 * @returns {boolean}
 */
const isValidMongoId = (value) => (value ? validator.isMongoId(String(value)) : false);

/**
 * isValidUkPostcode
 * Checks the value is in the format of a UK Postcode
 * @param {string} value
 * @returns {boolean}
 */
const isValidUkPostcode = (value) => REGEX.UK_POSTCODE.test(value);

module.exports = {
  isValidMongoId,
  isValidUkPostcode,
};
