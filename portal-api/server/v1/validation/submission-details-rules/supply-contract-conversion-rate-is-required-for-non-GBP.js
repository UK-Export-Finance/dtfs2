const { CURRENCY, REGEX } = require('@ukef/dtfs2-common');
const { orderNumber } = require('../../../utils/error-list-order-number');
const { hasValue } = require('../../../utils/string');

module.exports = (submissionDetails, errorList) => {
  const newErrorList = { ...errorList };

  if (hasValue(submissionDetails.supplyContractCurrency) && submissionDetails.supplyContractCurrency.id !== CURRENCY.GBP) {
    if (!hasValue(submissionDetails.supplyContractConversionRateToGBP)) {
      newErrorList.supplyContractConversionRateToGBP = {
        order: orderNumber(newErrorList),
        text: 'Supply Contract conversion rate is required for non-GBP currencies',
      };
    } else if (!submissionDetails.supplyContractConversionRateToGBP.match(REGEX.CONVERSION_RATE_UP_TO_SIX_DECIMALS)) {
      newErrorList.supplyContractConversionRateToGBP = {
        order: orderNumber(newErrorList),
        text: 'Supply Contract conversion rate must be a number with up to 6 decimal places',
      };
    }
  }

  return newErrorList;
};
