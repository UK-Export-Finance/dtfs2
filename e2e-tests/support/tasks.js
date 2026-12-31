const crypto = require('node:crypto');
require('./register-common-typescript');
require('../../utils/register-paths.cjs');
const { MongoDbClient } = require('@ukef/dtfs2-common/mongo-db-client');
const { SqlDbDataSource } = require('@ukef/dtfs2-common/sql-db-connection');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const {
  hash,
  CRYPTO,
  HEX_STRING_TYPE,
  OTP,
  UtilisationReportEntity,
  FeeRecordEntity,
  PaymentEntity,
  AzureFileInfoEntity,
  PaymentMatchingToleranceEntity,
  FeeRecordCorrectionTransientFormDataEntity,
  FeeRecordCorrectionRequestTransientFormDataEntity,
  FeeRecordCorrectionEntity,
} = require('@ukef/dtfs2-common');
const createTfmDealToInsertIntoDb = require('../tfm/cypress/fixtures/create-tfm-deal-to-insert-into-db');
const createTfmFacilityToInsertIntoDb = require('../tfm/cypress/fixtures/create-tfm-facility-to-insert-into-db');
const { DB_COLLECTIONS } = require('../e2e-fixtures/dbCollections');
const { ZERO_THRESHOLD_PAYMENT_MATCHING_TOLERANCES, PORTAL_2FA_ACCESS_CODE } = require('../e2e-fixtures');
const { generateVersion0GefDealDatabaseDocument, generateVersion0GefFacilityDatabaseDocument } = require('../e2e-fixtures/deal-versioning.fixture');

SqlDbDataSource.initialize()
  .then(() => console.info('✅ Successfully initialised connection to SQL database'))
  .catch((error) => console.error('❌ Failed to initialise connection to SQL database:', error));

module.exports = {
  createTasks: () => {
    const db = new MongoDbClient();

    const usersCollectionName = 'users';
    const tfmDealsCollectionName = 'tfm-deals';
    const tfmFacilitiesCollectionName = 'tfm-facilities';

    const getUsersCollection = () => db.getCollection(usersCollectionName);
    const getTfmDealsCollection = () => db.getCollection(tfmDealsCollectionName);
    const getTfmFacilitiesCollection = () => db.getCollection(tfmFacilitiesCollectionName);

    const log = (message) => {
      console.info('Cypress log %s', message);
      return null;
    };

    const getUserFromDbByEmail = async (email) => {
      const users = await getUsersCollection();
      return users.findOne({ email: { $eq: email } });
    };

    const getUserFromDbByUsername = async (username) => {
      const users = await getUsersCollection();
      return users.findOne({ username: { $eq: username } });
    };

    /**
     * Updates a portal user document by username for E2E setup/teardown.
     *
     * This is used by tests that need to temporarily adjust a seeded user's
     * role or other simple fields without going through the UI.
     */
    const updatePortalUserByUsername = async ({ username, update }) => {
      const users = await getUsersCollection();

      return users.updateOne({ username: { $eq: username } }, { $set: update });
    };

    const overridePortalUserSignInTokenWithValidTokenByUsername = async ({ username, newSignInToken }) => {
      const thirtyMinutesInMilliseconds = 30 * 60 * 1000;
      const saltValue = crypto.randomBytes(64);
      const hashValue = crypto.pbkdf2Sync(newSignInToken, saltValue, 210000, 64, 'sha512');
      const saltHex = saltValue.toString('hex');
      const hashHex = hashValue.toString('hex');
      const expiry = Date.now() + thirtyMinutesInMilliseconds;
      const userCollection = await getUsersCollection();
      return userCollection.updateOne({ username: { $eq: username } }, { $set: { signInTokens: [{ hashHex, saltHex, expiry }] } });
    };

    const overridePortalUserSignInTokensByUsername = async ({ username, newSignInTokens }) => {
      const signInTokens = newSignInTokens.map((newSignInToken) => {
        const { signInTokenFromLink, expiry } = newSignInToken;

        const iterations = 210000;
        const keyLength = 64;
        const digest = 'sha512';
        const stringType = 'hex';

        const saltValue = crypto.randomBytes(64);
        const hashValue = crypto.pbkdf2Sync(signInTokenFromLink, saltValue, iterations, keyLength, digest);
        const saltHex = saltValue.toString(stringType);
        const hashHex = hashValue.toString(stringType);

        return { saltHex, hashHex, expiry };
      });

      const userCollection = await getUsersCollection();
      return userCollection.updateOne({ username: { $eq: username } }, { $set: { signInTokens } });
    };

    const resetPortalUserStatusAndNumberOfSignInLinks = async (username) => {
      const users = await getUsersCollection();
      return users.updateOne(
        { username: { $eq: username } },
        {
          $set: {
            'user-status': 'active',
          },
          $unset: {
            signInLinkSendDate: '',
            signInLinkSendCount: '',
            blockedStatusReason: '',
            signInLikeTokens: '',
            disabled: '',
          },
        },
      );
    };

    /**
     * Override the user's signInOTPSendCount in the DB for E2E tests.
     *
     * Note: the app computes attempts remaining as
     * `MAX_SIGN_IN_ATTEMPTS - signInOTPSendCount` and increments the DB
     * count before calculating remaining. Specs in this suite set `count`
     * directly when calling this task. To derive a `count` that yields a
     * desired `attemptsLeft`, use: `count = MAX_SIGN_IN_ATTEMPTS - 1 - attemptsLeft`.
     */
    const overridePortalUserSignInOTPSendCount = async ({ username, count }) => {
      const users = await getUsersCollection();
      return users.updateOne({ username: { $eq: username } }, { $set: { signInOTPSendCount: count } });
    };

    /**
     * overrides portal user's generated OTP with a mocked valid OTP to allow tests to bypass the need to retrieve the OTP from email
     * generates a salt and hash hex for the OTP and adds an expiry
     * inserts the OTP details into the user's record in the database
     */
    const overridePortalUserSignInOTPWithValidTokenByUsername = async ({ username }) => {
      const users = await getUsersCollection();

      const thirtyMinutesInMilliseconds = OTP.DURATION_MILLISECONDS;
      const stringType = HEX_STRING_TYPE;

      const saltBuffer = crypto.randomBytes(CRYPTO.SALT.BYTES);

      const saltHex = saltBuffer.toString(stringType);

      const hashHex = hash(PORTAL_2FA_ACCESS_CODE, saltHex).toString(stringType);

      const expiry = Date.now() + thirtyMinutesInMilliseconds;

      return users.updateOne(
        { username: { $eq: username } },
        {
          $set: {
            'user-status': 'active',
            signInTokens: [{ hashHex, saltHex, expiry }],
          },
        },
      );
    };

    /**
     * Overrides portal user's generated OTP with an expired token for testing expiry flow.
     * Sets the expiry timestamp to 31 minutes in the past (beyond the 30-minute OTP duration).
     * This allows E2E tests to verify that the application correctly detects and handles expired OTPs.
     */
    const overridePortalUserSignInOTPWithExpiredToken = async ({ username }) => {
      const users = await getUsersCollection();

      const thirtyOneMinutesInMilliseconds = 31 * 60 * 1000;
      const stringType = HEX_STRING_TYPE;

      const saltBuffer = crypto.randomBytes(CRYPTO.SALT.BYTES);

      const saltHex = saltBuffer.toString(stringType);

      const hashHex = hash(PORTAL_2FA_ACCESS_CODE, saltHex).toString(stringType);

      const expiry = Date.now() - thirtyOneMinutesInMilliseconds;

      return users.updateOne(
        { username: { $eq: username } },
        {
          $set: {
            'user-status': 'active',
            signInTokens: [{ hashHex, saltHex, expiry }],
          },
        },
      );
    };

    /**
     * resets the portal user's OTP status and number of OTPs sent to ensure the user is in the correct state for testing OTP sign in flow
     */
    const resetPortalUserStatusAndNumberOfSignInOTPs = async (username) => {
      const users = await getUsersCollection();

      return users.updateOne(
        { username: { $eq: username } },
        {
          $set: {
            'user-status': 'active',
          },
          $unset: {
            signInOTPSendDate: '',
            signInOTPSendCount: '',
            blockedStatusReason: '',
            signInTokens: '',
            disabled: '',
          },
        },
      );
    };

    /**
     * Inserts utilisation report details to the SQL database
     * @param {Partial<UtilisationReportEntity[]>} utilisationReports
     * @returns {Promise<UtilisationReportEntity[]>} The inserted reports
     */
    const insertUtilisationReportsIntoDb = async (utilisationReports) => {
      const utilisationReportRepo = SqlDbDataSource.getRepository(UtilisationReportEntity);
      const saveOperations = utilisationReports.map((utilisationReport) => utilisationReportRepo.save(utilisationReport));
      return await Promise.all(saveOperations);
    };

    /**
     * Deletes all the rows from the utilisation report table
     */
    const removeAllUtilisationReportsFromDb = async () => await SqlDbDataSource.createQueryBuilder().from(UtilisationReportEntity).delete().execute();

    /**
     * Inserts fee records to the SQL database
     * @param {FeeRecordEntity[]} feeRecords
     * @returns {Promise<FeeRecordEntity[]>} The inserted fee records
     */
    const insertFeeRecordsIntoDb = async (feeRecords) => await SqlDbDataSource.manager.save(FeeRecordEntity, feeRecords);

    /**
     * Inserts fee record corrections into the SQL database
     * @param {FeeRecordCorrectionEntity[]} corrections
     * @returns {Promise<FeeRecordEntity[]>} The inserted fee records
     */
    const insertFeeRecordCorrectionsIntoDb = async (corrections) => await SqlDbDataSource.manager.save(FeeRecordCorrectionEntity, corrections);

    /**
     * Fetches fee records with corrections and payments from the SQL database by ID
     * @param {string} feeRecordId
     * @returns The feeRecord with the specified ID
     */
    const getFeeRecordById = async (feeRecordId) =>
      await SqlDbDataSource.manager.findOne(FeeRecordEntity, {
        where: { id: feeRecordId },
        relations: {
          payments: true,
          corrections: true,
        },
      });

    /**
     * Deletes all the rows from the payment matching tolerance table
     */
    const removeAllPaymentMatchingTolerancesFromDb = async () =>
      await SqlDbDataSource.createQueryBuilder().from(PaymentMatchingToleranceEntity).delete().execute();

    /**
     * Deletes and inserts payment matching tolerances for each currency to the SQL database
     */
    const reinsertZeroThresholdPaymentMatchingTolerances = async () => {
      await SqlDbDataSource.createQueryBuilder().delete().from(PaymentMatchingToleranceEntity).execute();
      return await SqlDbDataSource.manager.save(PaymentMatchingToleranceEntity, ZERO_THRESHOLD_PAYMENT_MATCHING_TOLERANCES);
    };

    /**
     * Inserts payment matching tolerances to the SQL database
     * @param {PaymentMatchingToleranceEntity[]} tolerances
     * @returns {Promise<PaymentMatchingToleranceEntity[]>} The inserted tolerance
     */
    const insertPaymentMatchingTolerancesIntoDb = async (tolerances) => await SqlDbDataSource.manager.save(PaymentMatchingToleranceEntity, tolerances);

    /**
     * Inserts payments to the SQL database
     * @param {PaymentEntity[]} payments
     * @returns The inserted payments
     */
    const insertPaymentsIntoDb = async (payments) => await SqlDbDataSource.manager.save(PaymentEntity, payments);

    /**
     * Deletes all the rows from the payment table
     */
    const removeAllPaymentsFromDb = async () => await SqlDbDataSource.createQueryBuilder().delete().from(PaymentEntity).execute();

    /**
     * Deletes all the rows from the fee record table
     */
    const removeAllFeeRecordsFromDb = async () => await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordEntity).execute();

    /**
     * Deletes all rows from the fee record correction request transient form data table
     */
    const removeAllFeeRecordCorrectionRequestTransientFormDataFromDb = async () =>
      await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordCorrectionRequestTransientFormDataEntity).execute();

    /**
     * Deletes all rows from the fee record request transient form data table
     */
    const removeAllFeeRecordCorrectionTransientFormDataFromDb = async () =>
      await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordCorrectionTransientFormDataEntity).execute();

    /**
     * Deletes all data from the SQL database
     */
    const deleteAllFromSqlDb = async () =>
      await Promise.all([
        await SqlDbDataSource.createQueryBuilder().delete().from(PaymentEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(UtilisationReportEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(AzureFileInfoEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(PaymentMatchingToleranceEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordCorrectionRequestTransientFormDataEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordCorrectionTransientFormDataEntity).execute(),
        await SqlDbDataSource.createQueryBuilder().delete().from(FeeRecordCorrectionEntity).execute(),
      ]);

    const getAllBanks = async () => {
      const banks = await db.getCollection(DB_COLLECTIONS.BANKS);
      return banks.find().toArray();
    };

    const disablePortalUserByUsername = async (username) => {
      const users = await getUsersCollection();
      return users.updateOne(
        { username: { $eq: username } },
        {
          $set: {
            disabled: true,
          },
        },
      );
    };

    /**
     * Generates the specified number of TFM deals and inserts them directly
     * into the db. The UKEF deal ID of the first generated deal is 0000000001;
     * this is incremented for each subsequent deal while preserving a
     * 10-digit format prefixed with 00. The deal exporter is 'Company 1' for
     * the deals with odd numbered UKEF deal IDs and 'Company 2' for those with
     * even numbered UKEF deal IDs. This is to allow easy testing of searching
     * and sorting. Optionally, an array of MongoDB deal Object IDs to use can
     * be passed as the second argument - if the number of deals to insert
     * exceeds the length of this array (by n, say), then the last n deals will
     * have their MongoDB Object IDs autogenerated
     * @param {object} numberOfDealsToInsert The number of deals to insert
     * @param {Array} dealObjectIds An array of MongoDB deal Object IDs to use
     * @returns {Promise<object>} MongoDB document representing the result of the insertion
     */
    const insertManyTfmDeals = async (numberOfDealsToInsert, dealObjectIds = []) => {
      const deals = await getTfmDealsCollection();
      const dealsToInsert = [];
      for (let index = 0; index < numberOfDealsToInsert; index += 1) {
        const ukefDealId = `00${String(index + 1).padStart(8, '0')}`;
        const companyName = index % 2 === 0 ? 'Company 1' : 'Company 2';
        const dealObjectId = dealObjectIds[index];

        dealsToInsert.push(createTfmDealToInsertIntoDb(ukefDealId, companyName, dealObjectId));
      }
      return deals.insertMany(dealsToInsert);
    };

    const deleteAllTfmDeals = async () => {
      const deals = await getTfmDealsCollection();
      return deals.deleteMany({});
    };

    /**
     * Inserts many tfm facilities
     * @param {import('@ukef/dtfs2-common').TfmFacility[]} tfmFacilities
     * @returns {Promise<import('mongodb').InsertManyResult<import('mongodb').WithoutId<import('@ukef/dtfs2-common').TfmFacility>>[]>} The inserted tfm facilities
     */
    const insertManyTfmFacilities = async (tfmFacilities) => {
      const tfmFacilitiesCollection = await getTfmFacilitiesCollection();
      return await tfmFacilitiesCollection.insertMany(tfmFacilities);
    };

    /**
     * Generates the specified number of TFM facilities and inserts them directly
     * into the db. It also inserts two deals (to link the facilities to).
     * The UKEF facility ID of the first generated facility is 0000000001;
     * this is incremented for each subsequent facility while preserving
     * a 10-digit format prefixed with 00. The inserted facilities
     * alternate with respect to which of the two deals they are linked to. This
     * is to allow easy testing of searching and sorting
     * @param {object} numberOfFacilitiesToInsert The number of facilities to insert
     * @returns {Promise<object>} MongoDB document representing the result of the insertion
     */
    const insertManyTfmFacilitiesAndTwoLinkedDeals = async (numberOfFacilitiesToInsert) => {
      const dealObjectIds = ['65f18fd9cb063105fd4be63f', '65f18fd9cb063105fd4be645'];

      insertManyTfmDeals(2, dealObjectIds);

      const facilities = await getTfmFacilitiesCollection();
      const facilitiesToInsert = [];

      for (let index = 0; index < numberOfFacilitiesToInsert; index += 1) {
        const ukefFacilityId = `00${String(index + 1).padStart(8, '0')}`;
        const dealObjectId = dealObjectIds[index % 2];
        facilitiesToInsert.push(createTfmFacilityToInsertIntoDb(ukefFacilityId, dealObjectId));
      }
      return facilities.insertMany(facilitiesToInsert);
    };

    const deleteAllTfmFacilities = async () => {
      const facilities = await getTfmFacilitiesCollection();
      return facilities.deleteMany({});
    };

    const insertVersion0Deal = async (makerUserName) => {
      const dealsCollection = await db.getCollection(DB_COLLECTIONS.DEALS);
      const usersCollection = await getUsersCollection();

      const maker = await usersCollection.findOne({ username: makerUserName });

      return dealsCollection.insertOne(generateVersion0GefDealDatabaseDocument(maker));
    };

    const insertVersion0Facility = async (dealId) => {
      const facilitiesCollection = await db.getCollection(DB_COLLECTIONS.FACILITIES);

      return facilitiesCollection.insertOne(generateVersion0GefFacilityDatabaseDocument(dealId));
    };

    /**
     * Runs the load script with the specified command - after Cypress 16 update, cy.exec is deprecated
     * This task is used to run the npm run load script in the utils directory, which is located at the root of the repo
     * Takes optional command argument to pass to the load script, otherwise runs the load script without any arguments
     * If an error occurs, it will be logged to the console and the task will return null
     * @param {string} command The command to pass to the load script
     * @returns {Promise<null>} Always returns null
     */
    const runLoadData = async (command) => {
      const execFileAsync = promisify(execFile);
      // npm command is different on Windows vs Unix-based systems (Linux, macOS)
      const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

      // The utils directory is located at the root of the repo, so we need to resolve the path to it
      const repoRoot = path.resolve(__dirname, '..', '..');
      // utils directory is ./utils
      const utilsDir = path.join(repoRoot, 'utils');

      // If a command is provided, we pass it to the load script, otherwise we just run the load script without any arguments
      const npmCommandGenerator = command ? ['run', 'load:e2e', '--', command] : ['run', 'load'];

      // Run the load script in the utils directory
      const { stdout, stderr } = await execFileAsync(npmCommand, npmCommandGenerator, {
        cwd: utilsDir,
      });

      if (stdout) {
        console.info(stdout);
      }

      if (stderr) {
        console.error(stderr);
      }

      return null;
    };

    return {
      log,
      getUserFromDbByEmail,
      getUserFromDbByUsername,
      updatePortalUserByUsername,
      overridePortalUserSignInOTPSendCount,
      overridePortalUserSignInTokenWithValidTokenByUsername,
      overridePortalUserSignInTokensByUsername,
      overridePortalUserSignInOTPWithValidTokenByUsername,
      overridePortalUserSignInOTPWithExpiredToken,
      resetPortalUserStatusAndNumberOfSignInLinks,
      resetPortalUserStatusAndNumberOfSignInOTPs,
      disablePortalUserByUsername,
      insertManyTfmDeals,
      deleteAllTfmDeals,
      insertManyTfmFacilities,
      insertManyTfmFacilitiesAndTwoLinkedDeals,
      deleteAllTfmFacilities,
      getAllBanks,
      insertUtilisationReportsIntoDb,
      removeAllUtilisationReportsFromDb,
      insertVersion0Deal,
      insertVersion0Facility,
      insertFeeRecordsIntoDb,
      insertFeeRecordCorrectionsIntoDb,
      getFeeRecordById,
      removeAllPaymentMatchingTolerancesFromDb,
      reinsertZeroThresholdPaymentMatchingTolerances,
      insertPaymentMatchingTolerancesIntoDb,
      insertPaymentsIntoDb,
      removeAllPaymentsFromDb,
      removeAllFeeRecordsFromDb,
      deleteAllFromSqlDb,
      removeAllFeeRecordCorrectionRequestTransientFormDataFromDb,
      removeAllFeeRecordCorrectionTransientFormDataFromDb,
      runLoadData,
    };
  },
};
