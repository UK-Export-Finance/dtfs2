const { ROLES } = require('@ukef/dtfs2-common');
const { PORTAL_LOGIN_STATUS } = require('@ukef/dtfs2-common');
const { createApi } = require('@ukef/dtfs2-common/api-test');
const { login, sendSignInOTP, loginWithSignInOtp, validatePartialAuthToken } = require('../../server/api');
const app = require('../../server/createApp');
const extractSessionCookie = require('../helpers/extractSessionCookie');
const mockLogin = require('../helpers/login');

const { post } = createApi(app);

const allRoles = Object.values(ROLES);
const email = 'mock email';
const password = 'mock password';
const accessCode = '123456';

const loginWithSignInOtpAsRole = (role) => () => ({
  loginStatus: PORTAL_LOGIN_STATUS.VALID_2FA,
  token: 'mock authenticated token',
  user: { roles: [role] },
});

const completeLoginWithOTP = async (role) => {
  login.mockImplementation(mockLogin());
  sendSignInOTP.mockResolvedValue({ data: { numberOfSignInOtpAttemptsRemaining: 2 } });
  validatePartialAuthToken.mockClear();
  loginWithSignInOtp.mockClear();
  loginWithSignInOtp.mockImplementation(loginWithSignInOtpAsRole(role));

  const sessionCookie = await post({ email, password }).to('/login').then(extractSessionCookie);
  const response = await post({ sixDigitAccessCode: accessCode }, { Cookie: sessionCookie }).to('/login/check-your-email-access-code');

  expect(validatePartialAuthToken).toHaveBeenCalledWith('mock login token');
  expect(loginWithSignInOtp).toHaveBeenCalledWith({ token: 'mock login token', userId: 'mock-user-id', signInOTP: accessCode });
  expect(response.status).toEqual(200);
  expect(response.text).toContain('http-equiv="Refresh"');

  return sessionCookie;
};

const withRoleValidationApiTests = ({
  makeRequestWithHeaders,
  whitelistedRoles,
  successCode,
  successHeaders,
  disableHappyPath, // TODO DTFS2-6654: remove and test happy paths.
  redirectUrlForInvalidRoles,
}) => {
  const nonWhitelistedRoles = allRoles.filter((role) => !whitelistedRoles.includes(role));

  describe('role validation', () => {
    if (!disableHappyPath) {
      // TODO DTFS2-6654: remove and test happy paths.
      if (whitelistedRoles.length) {
        describe('whitelisted roles', () => {
          it.each(whitelistedRoles)(`returns a ${successCode} response if the user only has the '%s' role`, async (allowedRole) => {
            const sessionCookie = await completeLoginWithOTP(allowedRole);
            const response = await makeRequestWithHeaders({ Cookie: sessionCookie });

            expect(response.status).toEqual(successCode);

            if (successHeaders) {
              for (const [key, value] of Object.entries(successHeaders)) {
                expect(response.headers[key]).toEqual(value);
              }
            }
          });
        });
      }
    }

    if (nonWhitelistedRoles.length) {
      describe('non-whitelisted roles', () => {
        it.each(nonWhitelistedRoles)("returns a 302 response if the user only has the '%s' role", async (disallowedRole) => {
          const sessionCookie = await completeLoginWithOTP(disallowedRole);
          const response = await makeRequestWithHeaders({ Cookie: sessionCookie });

          expect(response.status).toEqual(302);
          const redirectUrl = redirectUrlForInvalidRoles ?? '/';
          expect(response.headers.location).toEqual(redirectUrl);
        });
      });
    }
  });
};

module.exports = {
  completeLoginWithOTP,
  withRoleValidationApiTests,
};
