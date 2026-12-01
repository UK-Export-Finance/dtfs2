const api = require('./api');
const MOCKS = require('./mocks');
const { TEST_USERS } = require('./mocks/sso-users');

/**
 * Creates all TFM teams before seeding users. Mock SSO uses the shared SSO
 * accounts and the SSO redirect API; the legacy flow uses password fixtures.
 *
 * @param {string | undefined} token - Legacy TFM session token; unused for SSO.
 * @param {object} [options] - User-seeding mode selected by the loader.
 * @param {boolean} [options.useSsoMock=false] - Seed users through mock SSO.
 * @returns {Promise<void>} Resolves after all teams and users have been created.
 */
const insertMocks = async (token, { useSsoMock = false } = {}) => {
  console.info('Teams');
  const createTeams = Object.values(MOCKS.TEAMS).map((team) => api.createTeam(team));
  await Promise.all(createTeams);

  console.info('Users');
  const createUsers = useSsoMock
    ? Object.values(TEST_USERS).map((user) => api.createSsoUser(user))
    : Object.values(MOCKS.USERS).map((user) => api.createTfmUser(user, token));
  await Promise.all(createUsers);
};

module.exports = insertMocks;
