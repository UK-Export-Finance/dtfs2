const { submitDeal, login } = require('./api');
const { ALIAS_KEY } = require('../../fixtures/constants');

module.exports = (dealId, dealType, opts) => {
  console.info('submitDeal::');
  const { username, password } = opts;

  const submission = Cypress.expose('FF_TFM_SSO_ENABLED')
    ? submitDeal(dealId, dealType)
    : login(username, password).then((token) => submitDeal(dealId, dealType, token));

  return submission.then((deal) => {
    return cy
      .wrap(deal)
      .as(ALIAS_KEY.SUBMIT_DEAL)
      .then(() => deal);
  });
};
