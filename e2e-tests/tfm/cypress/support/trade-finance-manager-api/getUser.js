const { getUser, login, loginWithSso } = require('./api');
const { getSsoEmail } = require('../../../../support/get-sso-email');

module.exports = (usernameToGet, opts) => {
  console.info('getUser::');
  const { username, password } = opts;

  if (Cypress.expose('FF_TFM_SSO_ENABLED') === 'true') {
    return loginWithSso(username).then((token) => getUser(getSsoEmail(usernameToGet), token));
  }

  return login(username, password).then((token) => getUser(usernameToGet, token));
};
