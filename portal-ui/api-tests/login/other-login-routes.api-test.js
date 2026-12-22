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

const { HttpStatusCode } = require('axios');
const { ROLES } = require('@ukef/dtfs2-common');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const { withRoleValidationApiTests } = require('../common-tests/role-validation-api-tests');
const app = require('../../server/createApp');
const { generateApp } = require('../../server/generateApp');

const { get, post } = createApi(app);

const allRoles = Object.values(ROLES);

const pwdResetToken = 'pwd-reset-token';

describe('GET /logout', () => {
  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => get('/logout', {}, headers),
    whitelistedRoles: allRoles,
    successCode: HttpStatusCode.Found,
    successHeaders: { location: '/login' },
  });

  describe('session cookie expiry', () => {
    const originalEnv = process.env;

    afterEach(() => {
      process.env = originalEnv;
    });

    it.each([
      {
        protocol: 'http',
        https: 'false',
        expectedCookie: 'dtfs-session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Strict',
      },
      {
        protocol: 'https',
        https: 'true',
        expectedCookie: '__Host-dtfs-session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict',
      },
    ])('should expire the session cookie over $protocol', async ({ protocol, https, expectedCookie }) => {
      // Arrange
      process.env = { ...originalEnv, HTTPS: https };
      const { get: getForProtocol } = createApi(generateApp());

      // Act
      const response = await getForProtocol('/logout', {}, { 'X-Forwarded-Proto': protocol });

      // Assert
      expect(response.status).toEqual(HttpStatusCode.Found);
      expect(response.headers.location).toEqual('/login');
      expect(response.headers['set-cookie']).toContain(expectedCookie);
    });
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
