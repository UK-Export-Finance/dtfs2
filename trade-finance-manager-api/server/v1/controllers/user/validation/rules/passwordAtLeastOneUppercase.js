const { REGEX } = require('@ukef/dtfs2-common');

module.exports = (user, change) => {
  if (change && change.password && !change.password.match(REGEX.PASSWORD_UPPERCASE)) {
    return [
      {
        password: {
          order: '5',
          text: 'Your password must contain at least one upper-case character.',
        },
      },
    ];
  }

  return [];
};
