/**
 * Must stay above all imports: some dependencies load utils/.env during require(),
 * mutating process.env with host-only settings such as SQL_DB_HOST=localhost.
 * Capture the original shell environment so Docker Compose uses its normal root
 * configuration; moving this below imports can break database connections in containers.
 */
const dockerEnv = { ...process.env };

const { execFileSync } = require('node:child_process');
const path = require('node:path');
const dotenv = require('dotenv');
const axios = require('axios');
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

const rootDirectory = path.resolve(__dirname, '../..');
/**
 * As SSO mocking requires starting a docker container
 * flag for checking that the container start has been attempted
 * inits at false
 */
let ssoMockStartupAttempted = false;

/**
 * Resets and seeds Portal, GEF and TFM data. With SSO enabled, starts the local
 * mock and validates its health/authorization URL before any destructive work.
 * TFM users are then seeded through SSO; otherwise a temporary password-based
 * account is used. On loading failure, attempts database cleanup before rejecting.
 * The run() wrapper handles mock shutdown and restoration of TFM configuration.
 *
 * @returns {Promise<void>} Resolves after seeding and closing the database client.
 */
const init = async () => {
  console.info('\n\r⚡ Mock data loader\n\r');

  const commands = process.argv;

  // if SSO is enabled
  if (isTfmSsoEnabled) {
    const { tenantId, browserUrl } = require('../login-microsoftonline-com-mock/src/config');

    // ensures that this is local environment
    if (!['localhost', '127.0.0.1'].includes(new URL(process.env.TFM_API_URL).hostname)) {
      throw new Error('The local SSO mock requires a localhost TFM_API_URL');
    }

    // set flag to true as container start is being attempted
    ssoMockStartupAttempted = true;
    execFileSync('npm', ['run', 'start-sso-mock'], {
      cwd: rootDirectory,
      stdio: 'inherit',
      env: dockerEnv,
    });

    // Fail before deleting data if the local mock is unavailable.
    await axios.get('http://localhost:3011/health');

    const { getSsoAuthCodeUrl } = require('./tfm/api');
    const { authCodeUrl } = await getSsoAuthCodeUrl();
    const authorizationUrl = new URL(authCodeUrl);

    if (authorizationUrl.origin !== browserUrl || authorizationUrl.pathname !== `/${tenantId}/oauth2/v2.0/authorize`) {
      throw new Error('TFM API is not using the local SSO mock. Run npm run start-sso-mock first.');
    }
  }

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
      console.info('\n\r🧹 Clean-up (local SSO mock)\n\r');
      await cleanAllTablesTfm();

      console.info('\n\r💾 Insertion (local SSO mock)\n\r');
      await insertMocksTfm(undefined, { useSsoMock: true });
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
};

/**
 * Runs data loading and manages cleanup of the temporary SSO mock.
 *
 * Calls init(), retaining any startup or loading error. If mock startup was
 * attempted, the finally block runs stop-sso-mock even when init() fails.
 * That command stops the mock and restores the normal TFM configuration.
 * It runs from the repository root using dockerEnv, matching startup.
 * Non-mock runs do not invoke this cleanup command.
 *
 * After cleanup, a single error is rethrown unchanged. If both loading and
 * cleanup fail, an AggregateError preserves both errors. The uncaught rejection
 * makes the script exit unsuccessfully. Success is logged only when loading
 * and any required cleanup have both completed without errors.
 *
 * @returns {Promise<void>} Resolves after successful loading and cleanup;
 * otherwise rejects with the loading error, cleanup error, or both.
 */
const run = async () => {
  const errors = [];

  try {
    await init();
  } catch (error) {
    errors.push(error);
  } finally {
    if (ssoMockStartupAttempted) {
      try {
        execFileSync('npm', ['run', 'stop-sso-mock'], {
          cwd: rootDirectory,
          stdio: 'inherit',
          env: dockerEnv,
        });
      } catch (cleanupError) {
        errors.push(cleanupError);
      }
    }
  }

  if (errors.length === 1) {
    throw errors[0];
  }

  if (errors.length > 1) {
    throw new AggregateError(errors, 'Mock data loading and restoring the normal TFM configuration failed');
  }

  console.info('\n\r✅ Insertion successful\n\r');
};

run();
