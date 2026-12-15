/**
 * Shares the loader's SSO accounts with the mock so account selection and token
 * issuance use the same identities, email addresses and TFM roles as seeding.
 */
const { TEST_USERS } = require('../../mock-data-loader/tfm/mocks/sso-users');

module.exports = { TEST_USERS };
