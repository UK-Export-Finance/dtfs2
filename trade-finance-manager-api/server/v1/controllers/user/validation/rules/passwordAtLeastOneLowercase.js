const { REGEX } = require('@ukef/dtfs2-common');

module.exports = (user, change) => {
  if (change && change.password && !change.password.match(REGEX.PASSWORD_LOWERCASE)) {
    return [
      {
        password: {
          order: '2',
          text: 'Your password must contain at least one lower-case character.',
        },
      },
    ];
  }

  return [];
};
