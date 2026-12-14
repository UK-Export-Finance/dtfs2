jest.mock('@ukef/dtfs2-common', () => ({
  ...jest.requireActual('@ukef/dtfs2-common'),
  verify: jest.fn((req, res, next) => next()),
}));
jest.mock('../server/api', () => ({
  login: jest.fn(),
  sendSignInOTP: jest.fn(),
  loginWithSignInOtp: jest.fn(),
  validateToken: () => true,
  updateUser: jest.fn(),
  banks: jest.fn(),
  user: jest.fn(),
}));
jest.mock('../server/helpers/getApiData', () => () => []);

const {
  ROLES: { ADMIN },
} = require('@ukef/dtfs2-common');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const { PORTAL_LOGIN_STATUS } = require('@ukef/dtfs2-common');
const app = require('../server/createApp');
const mockLogin = require('./helpers/login');
const extractSessionCookie = require('./helpers/extractSessionCookie');
const { login, sendSignInOTP, updateUser, loginWithSignInOtp } = require('../server/api');
const { withRoleValidationApiTests } = require('./common-tests/role-validation-api-tests');

const email = 'mock email';
const password = 'mock password';
const _id = '64f736071f0fd6ecf617db8a';
const accessCode = '123456';
let sessionCookie;

const { get, post } = createApi(app);

describe('user routes', () => {
  beforeEach(async () => {
    login.mockImplementation(mockLogin());
    sendSignInOTP.mockResolvedValue({ data: { numberOfSignInOtpAttemptsRemaining: 2 } });
    loginWithSignInOtp.mockResolvedValue({
      loginStatus: PORTAL_LOGIN_STATUS.VALID_2FA,
      token: 'mock authenticated token',
      user: { roles: [ADMIN] },
    });
    sessionCookie = await post({ email, password }).to('/login').then(extractSessionCookie);
    await post({ sixDigitAccessCode: accessCode }, { Cookie: [sessionCookie] }).to('/login/check-your-email-access-code');
    updateUser.mockImplementation(() => Promise.resolve({ status: 200 }));
  });

  describe('GET /admin/users', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get('/admin/users', {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('GET /admin/users/create', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get('/admin/users/create', {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('POST /admin/users/create', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => post({}, headers).to('/admin/users/create'),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('GET /admin/users/edit/:_id', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get(`/admin/users/edit/${_id}`, {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('POST /admin/users/edit/:_id', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => post({}, headers).to(`/admin/users/edit/${_id}`),
      whitelistedRoles: [ADMIN],
      successCode: 302,
      successHeaders: { location: '/admin/users' },
    });

    describe('happy path', () => {
      it("redirects to '/admin/users' if the Portal API call to update the user returns a 200", async () => {
        const response = await post({}, { Cookie: [sessionCookie] }).to(`/admin/users/edit/${_id}`);

        expect(response.status).toEqual(302);
        expect(response.headers.location).toEqual('/admin/users');
      });
    });

    describe('unhappy path', () => {
      it('returns a 200 (i.e., re-renders the user edit page) if the Portal API call to update the user returns a 400', async () => {
        updateUser.mockImplementation(() => Promise.resolve({ status: 400, data: {} }));

        const response = await post({}, { Cookie: [sessionCookie] }).to(`/admin/users/edit/${_id}`);

        expect(response.status).toEqual(200);
      });
    });
  });

  describe('GET /admin/users/disable/:_id', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get(`/admin/users/disable/${_id}`, {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('GET /admin/users/enable/:_id', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get(`/admin/users/enable/${_id}`, {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });

  describe('GET /admin/users/:_id/change-password', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => get(`/admin/users/${_id}/change-password`, {}, headers),
      whitelistedRoles: [ADMIN],
      successCode: 200,
    });
  });

  describe('POST /admin/users/:_id/change-password', () => {
    withRoleValidationApiTests({
      makeRequestWithHeaders: (headers) => post({}, headers).to(`/admin/users/${_id}/change-password`),
      whitelistedRoles: [ADMIN],
      successCode: 302,
      successHeaders: { location: `/admin/users/edit/${_id}` },
      disableHappyPath: true, // TODO DTFS2-6654: remove and test happy path.
    });
  });
});
