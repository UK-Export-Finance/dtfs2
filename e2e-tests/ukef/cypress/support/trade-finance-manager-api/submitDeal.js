const { submitDeal } = require('./api');
const { BANK1_CHECKER1_WITH_MOCK_ID } = require('../../../../e2e-fixtures/portal-users.fixture');

module.exports = (dealId, dealType) => {
  console.info('submitDeal::');

  return submitDeal(dealId, dealType, undefined, BANK1_CHECKER1_WITH_MOCK_ID);
};
