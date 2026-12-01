const { isChangeStreamEnabled, isTfmSsoFeatureFlagEnabled } = require('@ukef/dtfs2-common');
const { createAndLogInAsInitialTfmUser, createAndLogInAsInitialUser, deleteInitialUser, deleteInitialTFMUser } = require('./user-helper');
const { mongoDbClient: db } = require('../drivers/db-client');
const cleanAllTablesPortal = require('./clean-all-tables-portal');
const insertMocks = require('./insert-mocks');
// GEF specific
const cleanAllTablesGef = require('./clean-all-tables-gef');
const insertMocksGef = require('./insert-mocks-gef');
// TFM specific
const cleanAllTablesTfm = require('./tfm/clean-all-tables-tfm');
const insertMocksTfm = require('./tfm/insert-mocks-tfm');
const { setupDeletionAuditLogsCollection, deleteDeletionAuditLogsCollection } = require('./setup-deletion-audit-logs');

const isTfmSsoEnabled = isTfmSsoFeatureFlagEnabled();
const isAuditLogEnabled = isChangeStreamEnabled();

const init = async () => {
  let endToEnd = false;
  console.info('\n\r⚡ Mock data loader\n\r');

  if (process.argv.includes('--e2e')) {
    endToEnd = true;
  }

  const commands = process.argv;

  try {
    // Portal
    console.info('\n\r➕ Portal\n\r');

    const portalToken = await createAndLogInAsInitialUser();

    // Clean tables
    console.info('\n\r🧹 Clean-up\n\r');
    await cleanAllTablesPortal(portalToken);
    await cleanAllTablesGef(portalToken);

    if (isAuditLogEnabled) {
      await deleteDeletionAuditLogsCollection();
    }

    // Insert mocks
    console.info('\n\r💾 Insertion\n\r');
    await insertMocks(portalToken, endToEnd, commands);
    await insertMocksGef(portalToken, endToEnd);

    if (isAuditLogEnabled) {
      await setupDeletionAuditLogsCollection();
    }

    // Residual accounts removal
    console.info('\n\r🗑️ Housekeeping\n\r');
    await deleteInitialUser(portalToken);

    // TFM
    if (isTfmSsoEnabled) {
      /**
       * if SSO is enabled,
       * then the TFM users and teams will be preserved
       * as they do not need to be wiped or recreated locally
       */
      console.info('\n\r🧹 Clean-up (preserving TFM users and teams)\n\r');
      await cleanAllTablesTfm({ preserveUsersAndTeams: true });
    } else {
      const tfmToken = await createAndLogInAsInitialTfmUser();

      console.info('\n\r🧹 Clean-up\n\r');
      await cleanAllTablesTfm();

      console.info('\n\r💾 Insertion\n\r');
      await insertMocksTfm(tfmToken);

      console.info('\n\r🗑️ Housekeeping\n\r');
      await deleteInitialTFMUser(tfmToken);
    }
  } catch (error) {
    console.error('❌ An error has occurred while insert mock data');

    try {
      if (process.env.CHANGE_STREAM_ENABLED === 'true') {
        await deleteDeletionAuditLogsCollection();
      }

      const portalToken = await createAndLogInAsInitialUser();
      await cleanAllTablesPortal(portalToken);
      await cleanAllTablesGef(portalToken);
      await cleanAllTablesTfm({ preserveUsersAndTeams: isTfmSsoEnabled });
    } catch (cleanError) {
      console.error('❌ An error has occurred while trying to clean tables %o', cleanError);
    }

    await db.close();
    throw error;
  }

  await db.close();
  console.info('\n\r✅ Insertion successful\n\r');
};

init();
