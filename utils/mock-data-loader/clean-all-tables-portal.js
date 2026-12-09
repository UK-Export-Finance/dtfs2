const { MONGO_DB_COLLECTIONS } = require('@ukef/dtfs2-common');
const api = require('./api');
const gefApi = require('./gef/api');
const centralApi = require('./centralApi');
const { mongoDbClient: db } = require('../drivers/db-client');
const { mockDataLoaderUser } = require('./user-helper');

const cleanBanks = async (token) => {
  console.info('Removing Banks');
  const banks = await api.listBanks(token);

  if (banks.length > 0) {
    for (const bank of banks) {
      await api.deleteBank(bank, token);
    }
  }
};

const cleanPortalBankList = async () => {
  console.info('Removing Portal bank list');
  const collection = await db.getCollection(MONGO_DB_COLLECTIONS.PORTAL_BANK_LIST);
  await collection.deleteMany({});
};

const cleanFacilities = async (token) => {
  console.info('Removing Facilities');

  const facilities = await centralApi.listFacilities();
  for (const facility of facilities) {
    if (facility.type === 'Bond' || facility.type === 'Loan') {
      await centralApi.deleteFacility(facility._id, token);
    }

    if (facility.type === 'Cash' || facility.type === 'Contingent') {
      await gefApi.deleteFacilities(facility, token);
    }
  }
};

const cleanDeals = async (token) => {
  console.info('Removing Deals');

  const deals = await api.listDeals(token);

  if (deals) {
    for (const deal of deals) {
      // NOTE: BSS and GEF deals use different MongoDB _ids.
      // Therefore they currently have their own endpoints to delete
      // to use the correct .find({ _id ... }) with or without ObjectId.
      // When BSS and GEF have the same _id generation,
      // they can use the same endpoint.
      if (deal.product === 'BSS/EWCS') {
        await api.deleteDeal(deal._id, token);
      }

      if (deal.product === 'GEF') {
        await gefApi.deleteDeal(deal._id, token);
      }
    }
  }
};

const cleanMandatoryCriteria = async (token) => {
  console.info('Removing BSS MCs');

  for (const mandatoryCriteria of await api.listMandatoryCriteria(token)) {
    await api.deleteMandatoryCriteria(mandatoryCriteria.version, token);
  }
};

const cleanEligibilityCriteria = async (token) => {
  console.info('Removing BSS ECs');

  for (const eligibilityCriteria of await api.listEligibilityCriteria(token)) {
    await api.deleteEligibilityCriteria(eligibilityCriteria.version, token);
  }
};

const cleanUsers = async (token) => {
  console.info('Removing Users');

  for (const user of await api.listUsers(token)) {
    if (user.username !== mockDataLoaderUser.username) {
      await api.deleteUser(user, token);
    }
  }
};

const cleanAllTablesPortal = async (token) => {
  await cleanBanks(token);
  await cleanPortalBankList();
  await cleanDeals(token);
  await cleanFacilities(token);
  await cleanMandatoryCriteria(token);
  await cleanEligibilityCriteria(token);
  await cleanUsers(token);
};

module.exports = cleanAllTablesPortal;
