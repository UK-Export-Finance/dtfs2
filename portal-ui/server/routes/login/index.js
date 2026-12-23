const express = require('express');
const { COOKIE, isHttps } = require('@ukef/dtfs2-common');
const { postCheckYourEmailAccessCode } = require('../../controllers/login/post-check-your-email-access-code');
const api = require('../../api');
const { requestParams, generateErrorSummary, errorHref, validationErrorHandler, getPortalBankListForLoginPage } = require('../../helpers');

const { getCheckYourEmailAccessCodePage } = require('../../controllers/login/get-check-your-email-access-code');
const { getResendAnotherAccessCodePage } = require('../../controllers/login/get-resend-another-access-code');
const { getNewAccessCodePage } = require('../../controllers/login/get-new-access-code-page');
const { postNewAccessCodePage } = require('../../controllers/login/post-new-access-code-page');
const { postResendAnotherAccessCodePage } = require('../../controllers/login/post-resend-another-access-code-page');
const { requestNewAccessCode } = require('../../controllers/login/get-request-new-access-code');
const { validatePartialAuthToken } = require('../middleware/validate-partial-auth-token');
const { getAccessCodeExpiredPage } = require('../../controllers/login/get-access-code-expired-page');
const { getAccountSuspendedPage } = require('../../controllers/login/get-account-suspended');
const { postLogin } = require('../../controllers/login/post-login');
const { LANDING_PAGES } = require('../../constants');

const router = express.Router();

/**
 * @openapi
 * /login:
 *   get:
 *     summary: Get login page
 *     tags: [Portal]
 *     description: Get login page
 *     responses:
 *       200:
 *         description: Ok
 *
 */
router.get(LANDING_PAGES.LOGIN, async (req, res) => {
  const { passwordreset, passwordupdated } = req.query;
  const banks = await getPortalBankListForLoginPage();

  return res.render('login/index.njk', {
    passwordreset,
    passwordupdated,
    user: req.session.user,
    banks,
  });
});

/**
 * @openapi
 * /login:
 *   post:
 *     summary: Post login
 *     tags: [Portal]
 *     description: Post login
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: password
 *     responses:
 *       200:
 *         description: Ok
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 *
 */
router.post(LANDING_PAGES.LOGIN, postLogin);

/**
 * @openapi
 * /logout:
 *   get:
 *     summary: Logout and redirect to login page
 *     tags: [Portal]
 *     description: Logout and redirect to login page
 *     responses:
 *       301:
 *         description: Resource moved permanently
 */
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    const secureCookie = isHttps();
    const cookieName = secureCookie ? COOKIE.NAME.SECURE : COOKIE.NAME.UNSECURE;

    // Clear the session cookie to ensure the user is fully logged out
    res.clearCookie(cookieName, {
      path: COOKIE.PATH,
      httpOnly: COOKIE.HTTP_ONLY,
      secure: secureCookie,
      sameSite: COOKIE.SAME_SITE,
    });

    res.redirect(LANDING_PAGES.LOGIN);
  });
});

/**
 * @openapi
 * /reset-password:
 *   get:
 *     summary: Get reset password page
 *     tags: [Portal]
 *     description: Get reset password page
 *     responses:
 *       200:
 *         description: Ok
 *
 */
router.get('/reset-password', (req, res) => {
  const { passwordreseterror } = req.query;
  return res.render('reset-password.njk', {
    passwordreseterror,
  });
});

/**
 * @openapi
 * /reset-password:
 *   post:
 *     summary: Post reset password
 *     tags: [Portal]
 *     description: Post reset password
 *     responses:
 *       301:
 *         description: Resource moved permanently
 *       400:
 *         description: Bad Request
 */
router.post('/reset-password', async (req, res) => {
  const emailError = {
    errMsg: 'Enter an email address in the correct format, for example, name@example.com',
    errRef: 'email',
  };
  const loginErrors = [];
  const { email } = req.body;

  if (!email) {
    loginErrors.push(emailError);
    return res.render('reset-password.njk', {
      errors: validationErrorHandler(loginErrors),
    });
  }

  const { success } = await api.resetPassword(email);

  if (success) {
    return res.redirect('/login?passwordreset=1');
  }

  // If all of the above fails
  return res.redirect('/reset-password?passwordreseterror=1');
});

/**
 * @openapi
 * /reset-password/:pwdResetToken:
 *   get:
 *     summary: Get change password page
 *     tags: [Portal]
 *     description: Get change password page
 *     responses:
 *       200:
 *         description: Ok
 *
 */
router.get('/reset-password/:pwdResetToken', (req, res) => {
  res.render('user/change-password.njk', { requireCurrentPassword: false });
});

/**
 * @openapi
 * /reset-password/:pwdResetToken:
 *   get:
 *     summary: Post change password
 *     tags: [Portal]
 *     description:  Post change password
 *     responses:
 *       301:
 *         description: Resource moved permanently
 *       400:
 *         description: Bad Request
 *
 *
 */
router.post('/reset-password/:pwdResetToken', async (req, res) => {
  const { pwdResetToken } = requestParams(req);
  const { data } = await api.resetPasswordFromToken(pwdResetToken, req.body);

  const formattedValidationErrors = generateErrorSummary(data.errors, errorHref);

  if (formattedValidationErrors && formattedValidationErrors.count > 0) {
    return res.render('user/change-password.njk', {
      requireCurrentPassword: false,
      validationErrors: formattedValidationErrors,
    });
  }

  return res.redirect('/login?passwordupdated=1');
});

/**
 * @openapi
 * /login/check-your-email-access-code:
 *   post:
 *     summary: Submit the check your email access code form
 *     tags: [Portal]
 *     description: Submit the check your email access code form
 *     responses:
 *       302:
 *         description: Redirect on successful code entry
 *       400:
 *         description: Bad Request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post('/login/check-your-email-access-code', validatePartialAuthToken, postCheckYourEmailAccessCode);

/**
 * @openapi
 * /login/check-your-email-access-code:
 *   get:
 *     summary: Render the check your email access code page
 *     tags: [Portal]
 *     description: Render the check your email access code page
 *     responses:
 *       200:
 *         description: Ok
 *       400:
 *         description: Bad Request
 *       500:
 *         description: Internal server error
 */
router.route('/login/check-your-email-access-code').get(validatePartialAuthToken, getCheckYourEmailAccessCodePage);

/**
 * @openapi
 * /login/new-access-code:
 *   get:
 *     summary: Render the new access code page
 *     tags: [Portal]
 *     description: Render the new access code page
 *     responses:
 *       200:
 *         description: Ok
 *       400:
 *         description: Bad Request
 *       500:
 *         description: Internal server error
 */
router.get('/login/new-access-code', validatePartialAuthToken, getNewAccessCodePage);

/**
 * @openapi
 * /login/new-access-code:
 *   post:
 *     summary: Post the new access code page
 *     tags: [Portal]
 *     description: Post the new access code page
 *     responses:
 *       301:
 *         description: Resource moved permanently
 *       400:
 *         description: Bad Request
 */
router.post('/login/new-access-code', validatePartialAuthToken, postNewAccessCodePage);

/**
 * @openapi
 * /login/resend-another-access-code:
 *   get:
 *     summary: Render the resend another access code page
 *     tags: [Portal]
 *     description: Render the resend another access code page
 *     responses:
 *       200:
 *         description: Ok
 *       400:
 *         description: Bad Request
 *       500:
 *         description: Internal server error
 */
router.get('/login/resend-another-access-code', validatePartialAuthToken, getResendAnotherAccessCodePage);

/**
 * @openapi
 * /login/resend-another-access-code:
 *   post:
 *     summary: Post the resend another access code page
 *     tags: [Portal]
 *     description: Post the resend another access code page
 *     responses:
 *       301:
 *         description: Resource moved permanently
 *       400:
 *         description: Bad Request
 */
router.post('/login/resend-another-access-code', validatePartialAuthToken, postResendAnotherAccessCodePage);

/**
 * @openapi
 * /login/temporarily-suspended-access-code:
 *   get:
 *     summary: Render temporarily suspended access code page
 *     tags: [Portal]
 *     description: Render temporarily suspended access code page
 *     responses:
 *       200:
 *         description: Ok
 */
router.get('/login/temporarily-suspended-access-code', getAccountSuspendedPage);

/**
 * @openapi
 * /login/request-new-access-code:
 *   get:
 *     summary: Request a new access code and navigate to the appropriate page
 *     tags: [Portal]
 *     description: Request a new sign-in OTP and navigate to the appropriate page
 *     responses:
 *       302:
 *         description: Resource moved temporarily
 *       500:
 *         description: Internal server error
 */
router.get('/login/request-new-access-code', validatePartialAuthToken, requestNewAccessCode);

/**
 * @openapi
 * /login/access-code-expired:
 *   get:
 *     summary: Render access code expired page
 *     tags: [Portal]
 *     description: Render access code expired page
 *     responses:
 *       200:
 *         description: Ok
 *       302:
 *         description: Redirect to /login if partial auth token is invalid
 */
router.route('/login/access-code-expired').all([validatePartialAuthToken]).get(getAccessCodeExpiredPage);

module.exports = router;
