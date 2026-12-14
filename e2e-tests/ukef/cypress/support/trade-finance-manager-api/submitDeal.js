const { submitDeal, login } = require('./api');
const { BUSINESS_SUPPORT_USER_1 } = require('../../../../e2e-fixtures/tfm-users.fixture');
const { BANK1_CHECKER1_WITH_MOCK_ID } = require('../../../../e2e-fixtures/portal-users.fixture');

module.exports = (dealId, dealType) => {
  console.info('submitDeal::');
  const { username, password } = BUSINESS_SUPPORT_USER_1;

  return login(username, password).then((token) => submitDeal(dealId, dealType, token, BANK1_CHECKER1_WITH_MOCK_ID));
};
