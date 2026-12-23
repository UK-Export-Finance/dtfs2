jest.mock('@ukef/dtfs2-common', () => ({
  ...jest.requireActual('@ukef/dtfs2-common'),
  verify: jest.fn((req, res, next) => next()),
}));

jest.mock('../../server/api', () => ({
  login: jest.fn(),
  validateToken: (token) => token === 'mock authenticated token',
  validatePartialAuthToken: jest.fn().mockResolvedValue(undefined),
  sendSignInOTP: jest.fn().mockResolvedValue({ data: { numberOfSignInOtpAttemptsRemaining: 2 } }),
  loginWithSignInOtp: jest.fn(),
  getPortalBankList: jest.fn().mockResolvedValue([]),
}));

const { AxiosError, HttpStatusCode } = require('axios');
const { when } = require('jest-when');
const { ROLES, PORTAL_LOGIN_STATUS } = require('@ukef/dtfs2-common');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const api = require('../../server/api');
const { withRoleValidationApiTests } = require('../common-tests/role-validation-api-tests');
const app = require('../../server/createApp');

const { post } = createApi(app);

const allRoles = Object.values(ROLES);

describe('POST /login', () => {
  const anEmail = 'an email';
  const aPassword = 'a password';
  const token = 'a token';

  afterEach(() => {
    jest.clearAllMocks();
  });

  const loginWith = ({ email, password }) => post({ email, password }).to('/login');

  withRoleValidationApiTests({
    makeRequestWithHeaders: (headers) => post({}, headers).to('/login'),
    whitelistedRoles: allRoles,
    successCode: HttpStatusCode.Ok,
  });

  describe('when the email is empty', () => {
    it('should not attempt to login', async () => {
      await loginWith({ email: '', password: aPassword });
      expect(api.login).not.toHaveBeenCalled();
    });
  });

  describe('when the password is empty', () => {
    it('should not attempt to login', async () => {
      await loginWith({ email: anEmail, password: '' });
      expect(api.login).not.toHaveBeenCalled();
    });
  });

  describe('when the login attempt does not succeed', () => {
    beforeEach(() => {
      when(api.login).calledWith(anEmail, aPassword).mockRejectedValueOnce(new AxiosError());
    });

    it('should render the login page with errors without sending an OTP', async () => {
      const { status, text } = await loginWith({ email: anEmail, password: aPassword });

      expect(status).toEqual(HttpStatusCode.Ok);
      expect(text).toContain('Enter an email address in the correct format');
      expect(text).toContain('Enter a valid password');
      expect(api.sendSignInOTP).not.toHaveBeenCalled();
    });
  });

  describe(`when the login attempt returns a ${HttpStatusCode.Forbidden}`, () => {
    beforeEach(() => {
      when(api.login)
        .calledWith(anEmail, aPassword)
        .mockRejectedValue({ response: { status: HttpStatusCode.Forbidden } });
    });

    it('should redirect to the temporarily suspended access code page', async () => {
      const { status, headers } = await loginWith({ email: anEmail, password: aPassword });

      expect(status).toEqual(HttpStatusCode.Found);
      expect(headers).toHaveProperty('location', '/login/temporarily-suspended-access-code');
    });
  });

  describe('when the login attempt succeeds', () => {
    beforeEach(() => {
      when(api.login)
        .calledWith(anEmail, aPassword)
        .mockResolvedValueOnce({
          token,
          loginStatus: PORTAL_LOGIN_STATUS.VALID_USERNAME_AND_PASSWORD,
          user: { email: anEmail },
        });
    });

    it('should send an OTP code', async () => {
      await loginWith({ email: anEmail, password: aPassword });
      expect(api.sendSignInOTP).toHaveBeenCalled();
    });

    it('should redirect the user to the check-your-email-access-code page if the sign in OTP is sent successfully', async () => {
      const { status, headers } = await loginWith({ email: anEmail, password: aPassword });

      expect(status).toEqual(HttpStatusCode.Found);
      expect(headers).toHaveProperty('location', '/login/check-your-email-access-code');
    });

    it('should render the problem-with-service page if the sign in OTP is not sent successfully', async () => {
      when(api.sendSignInOTP).calledWith(token).mockRejectedValueOnce(new AxiosError());

      const { status, headers } = await loginWith({ email: anEmail, password: aPassword });

      expect(status).toEqual(HttpStatusCode.Ok);
      expect(headers).not.toHaveProperty('location');
    });

    it(`should redirect to the temporarily suspended access code page if the sign in OTP returns ${HttpStatusCode.Forbidden}`, async () => {
      when(api.sendSignInOTP)
        .calledWith(token)
        .mockRejectedValueOnce({ response: { status: HttpStatusCode.Forbidden } });

      const { status, headers } = await loginWith({ email: anEmail, password: aPassword });

      expect(status).toEqual(HttpStatusCode.Found);
      expect(headers).toHaveProperty('location', '/login/temporarily-suspended-access-code');
    });
  });
});
