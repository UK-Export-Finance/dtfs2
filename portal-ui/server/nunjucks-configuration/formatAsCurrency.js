const { REGEX } = require('@ukef/dtfs2-common');

const formatAsCurrency = (value) => {
  if (value) {
    const str = String(value);
    const isEmpty = !str.trim().length > 0;

    let amount = 0;

    if (!isEmpty) {
      amount = parseFloat(str);
      amount = amount.toFixed(2).replace(REGEX.THOUSANDS_SEPARATOR_POSITION, '$&,');
    }

    return amount;
  }

  return null;
};

module.exports = formatAsCurrency;
