const { mongoDbClient } = require('../../drivers/db-client');
const api = require('./api');

const cleanTeams = async () => {
  console.info('Removing Teams');

  for (const team of await api.listTeams()) {
    await api.deleteTeam(team);
  }
};

const cleanUsers = async () => {
  console.info('Removing Users');

  for (const user of await api.listUsers()) {
    if (user.username !== 're-insert-mocks') {
      await api.deleteUser(user);
    }
  }
};

const cleanTfmDeals = async () => {
  console.info('Removing Deals');

  const tfmDeals = await api.listDeals();

  if (tfmDeals) {
    for (const deal of tfmDeals) {
      await api.deleteDeal(deal);
    }
  }
};

const cleanTfmFacilities = async () => {
  console.info('Removing Facilities');

  const tfmFacilitiesCollection = await mongoDbClient.getCollection('tfm-facilities');
  await tfmFacilitiesCollection.deleteMany({});
};

/**
 * Removes TFM teams, users, deals and facilities before reseeding.
 * User cleanup preserves the temporary re-insert-mocks account used by the
 * password-based loader; that account is removed separately after insertion.
 *
 * @returns {Promise<void>} Resolves when all TFM cleanup operations complete.
 */
const cleanAllTables = async () => {
  await cleanTeams();
  await cleanUsers();

  await cleanTfmDeals();
  await cleanTfmFacilities();
};

module.exports = cleanAllTables;
