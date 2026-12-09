const api = require('./api');
const MOCKS = require('./mocks');
const { TEST_USERS } = require('./mocks/sso-users');
const { createMockSsoTfmUsers } = require('../database/user-repository');

/**
 * Creates all TFM teams before seeding users. SSO accounts are validated and
 * inserted directly into MongoDB; the legacy flow uses password fixtures.
 *
 * @param {string | undefined} token - Legacy TFM session token; unused for SSO.
 * @param {object} [options] - User-seeding mode selected by the loader.
 * @param {boolean} [options.useSso=false] - Seed SSO-ready users without authentication.
 * @returns {Promise<void>} Resolves after all teams and users have been created.
 */
const insertMocks = async (token, { useSso = false } = {}) => {
  console.info('Inserting Teams');
  const createTeams = Object.values(MOCKS.TEAMS).map((team) => api.createTeam(team));
  await Promise.all(createTeams);

  console.info('Inserting Users');

  if (useSso) {
    await createMockSsoTfmUsers(
      Object.values(TEST_USERS).map((user) => ({
        oid: user.id,
        given_name: user.givenName,
        family_name: user.familyName,
        verified_primary_email: [user.email],
        roles: user.roles,
      })),
    );
  } else {
    const createUsers = Object.values(MOCKS.USERS).map((user) => api.createTfmUser(user, token));
    await Promise.all(createUsers);
  }
};

module.exports = insertMocks;
