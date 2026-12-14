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
  getPortalBankList: jest.fn().mockResolvedValue([]),
}));

const { ROLES } = require('@ukef/dtfs2-common');
const { HttpStatusCode } = require('axios');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const { withRoleValidationApiTests } = require('../common-tests/role-validation-api-tests');
const app = require('../../server/createApp');

const { get } = createApi(app);

const allRoles = Object.values(ROLES);

describe('GET /login', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => get('/login', {}, headers),
    whitelistedRoles: allRoles,
    successCode: HttpStatusCode.Ok,
  });
});
