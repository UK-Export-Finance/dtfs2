const dotenv = require('dotenv');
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

dotenv.config({ quiet: true });

// is TFM SSO enabled
const isTfmSsoEnabled = isTfmSsoFeatureFlagEnabled();
const isAuditLogEnabled = isChangeStreamEnabled();
const endToEnd = process.argv.includes('--e2e');

/**
 * Resets and seeds Portal, GEF and TFM data. With SSO enabled, inserts SSO-ready
 * TFM accounts directly without starting the Entra mock or changing services.
 * Otherwise a temporary password-based account is used. On loading failure,
 * attempts database cleanup before rejecting.
 *
 * @returns {Promise<void>} Resolves after seeding and closing the database client.
 */
const init = async () => {
  console.info('\n\r⚡ Mock data loader\n\r');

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
      console.info('\n\r🧹 Clean-up (SSO users)\n\r');
      await cleanAllTablesTfm();

      console.info('\n\r💾 Insertion (SSO users)\n\r');
      await insertMocksTfm(undefined, { useSso: true });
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
      await cleanAllTablesTfm();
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
