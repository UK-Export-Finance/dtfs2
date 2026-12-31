const Joi = require('joi');
const { REGEX } = require('@ukef/dtfs2-common');

/**
 * @param {string} year
 * @returns {boolean}
 * function to validate year on amendment pages contains 4 numbers only
 * returns true if validation error
 */
const amendmentYearValidation = (year) => {
  // validates the year is 4 digits long and only numbers and returns error in validation if not
  const schema = Joi.string().length(4).pattern(REGEX.DATE_YEAR_DIGITS).required();
  const validation = schema.validate(year);

  // return true if validation error exists, or false
  return !!validation.error;
};

module.exports = amendmentYearValidation;
