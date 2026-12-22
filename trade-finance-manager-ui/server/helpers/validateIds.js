const validator = require('validator');
const { REGEX } = require('@ukef/dtfs2-common');

/**
 * Helper function to validate a given value against a given regex
 * @param regex - the regex to validate against
 * @param value - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidRegex = (regex, value) => regex.test(value);

/**
 * Validates if a value is a valid group id
 * @param groupId - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidGroupId = (groupId) => isValidRegex(REGEX.SIGNED_INTEGER, groupId);

/**
 * Validates if a value is a valid group id
 * @param taskId - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidTaskId = (taskId) => isValidRegex(REGEX.SIGNED_INTEGER, taskId);

/**
 * Validates if a value is a valid sql id
 * @param id - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidSqlId = (id) => isValidRegex(REGEX.SIGNED_INTEGER, id);

/**
 * Validates if a value is a valid mongo id
 * @param mongoId - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidMongoId = (mongoId) => (mongoId ? validator.isMongoId(mongoId.toString()) : false);

/**
 * Validates if a value is a valid party urn.
 * @param partyUrn - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidPartyUrn = (partyUrn) => isValidRegex(REGEX.PARTY_URN, partyUrn);

/**
 * Validates if a value is a valid bank ID.
 * @param bankId - the value to validate
 * @returns Boolean - true if valid, false if not
 */
const isValidBankId = (bankId) => isValidRegex(REGEX.DATE_YEAR_DIGITS, bankId);

module.exports = {
  isValidMongoId,
  isValidGroupId,
  isValidTaskId,
  isValidPartyUrn,
  isValidSqlId,
  isValidBankId,
};
