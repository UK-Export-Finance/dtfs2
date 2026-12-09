const { decimalsCount } = require('@ukef/dtfs2-common/frontend');
const { REGEX } = require('@ukef/dtfs2-common');

const sanitizeCurrency = (originalValue = '') => {
  const sanitizedValue = originalValue.replace(REGEX.COMMA_BEFORE_THREE_DIGITS, '$1');
  const isCurrency = Boolean(Number(sanitizedValue) || sanitizedValue === '0');

  return {
    sanitizedValue: isCurrency ? sanitizedValue : originalValue,
    isCurrency,
    decimalPlaces: decimalsCount(Number(sanitizedValue)) < 3,
  };
};

module.exports = sanitizeCurrency;
