const { submitDeal } = require('./api');
const { ALIAS_KEY } = require('../../fixtures/constants');

module.exports = (deals) => {
  console.info('submitManyDeals::');
  const persistedDeals = [];

  cy.wrap(deals).each((dealToInsert) => {
    submitDeal(dealToInsert._id, dealToInsert.dealType).then((submittedDeal) => {
      persistedDeals.push(submittedDeal);
    });
  });
  cy.wrap(persistedDeals).as(ALIAS_KEY.SUBMIT_MANY_DEALS);
};
