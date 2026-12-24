const dashIfEmpty = (text) => {
  if (!text) {
    return '-';
  }

  const textStr = String(text);

  const isEmpty = !(textStr && textStr.trim().length && textStr !== 'NaN');
  return isEmpty ? '-' : textStr;
};

module.exports = dashIfEmpty;
