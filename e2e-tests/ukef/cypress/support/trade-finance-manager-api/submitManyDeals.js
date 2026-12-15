const { submitDeal } = require('./api');

module.exports = (deals) => {
  console.info('submitManyDeals::');
  const persistedDeals = [];

  deals.forEach((dealToInsert) => {
    submitDeal(dealToInsert._id, dealToInsert.dealType).then(() => {
      persistedDeals.push(dealToInsert);

      if (persistedDeals.length === deals.length) {
        return persistedDeals;
      }

      return null;
    });
  });
};
