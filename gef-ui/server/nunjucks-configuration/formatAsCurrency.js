const { REGEX } = require('@ukef/dtfs2-common');

const formatAsCurrency = (str) => {
  const isEmpty = !(str && str.trim().length > 0);
  let amount = 0;

  if (!isEmpty) {
    amount = parseFloat(str, 10);
    amount = amount.toFixed(2).replace(REGEX.THOUSANDS_SEPARATOR_POSITION, '$&,');
  }

  return isEmpty ? '-' : amount;
};

module.exports = formatAsCurrency;
