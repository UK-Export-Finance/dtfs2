const sortArrayOfObjectsAlphabetically = (arr, field) => arr.sort((objA, objB) => objA[field].localeCompare(objB[field]));

module.exports = {
  sortArrayOfObjectsAlphabetically,
};
