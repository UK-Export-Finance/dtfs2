jest.mock('@ukef/dtfs2-common', () => ({
  ...jest.requireActual('@ukef/dtfs2-common'),
  verify: jest.fn((req, res, next) => next()),
}));
jest.mock('../../server/api', () => ({
  login: jest.fn(),
  sendSignInOTP: jest.fn(),
  loginWithSignInOtp: jest.fn(),
  validateToken: (token) => token === 'mock authenticated token',
  validatePartialAuthToken: jest.fn().mockResolvedValue(undefined),
}));

const { ROLES } = require('@ukef/dtfs2-common');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const { withRoleValidationApiTests } = require('../common-tests/role-validation-api-tests');
const app = require('../../server/createApp');

const { get, post } = createApi(app);

const allRoles = Object.values(ROLES);

const pwdResetToken = 'pwd-reset-token';

describe('GET /logout', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => get('/logout', {}, headers),
    whitelistedRoles: allRoles,
    successCode: 302,
    successHeaders: { location: '/login' },
  });
});

describe('GET /reset-password', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => get('/reset-password', {}, headers),
    whitelistedRoles: allRoles,
    successCode: 200,
  });
});

describe('POST /reset-password', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => post({}, headers).to('/reset-password'),
    whitelistedRoles: allRoles,
    successCode: 200,
  });
});

describe('GET /reset-password/:pwdResetToken', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => get(`/reset-password/${pwdResetToken}`, {}, headers),
    whitelistedRoles: allRoles,
    successCode: 200,
  });
});
