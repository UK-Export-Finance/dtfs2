const displayName = (person) => {
  let response = '-';

  if (person && person !== null && person.lastName !== null) {
    response = `${person.firstName} ${person.lastName}`;
  }

  return response;
};

module.exports = displayName;
