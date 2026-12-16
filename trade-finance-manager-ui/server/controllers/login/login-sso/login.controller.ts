import { Request, Response } from 'express';
import { CustomExpressRequest, EntraIdAuthCodeRedirectResponseBody, HandleSsoRedirectFormUiRequest, InvalidPayloadError } from '@ukef/dtfs2-common';
import { isVerifiedPayload } from '@ukef/dtfs2-common/payload-verification';
import { ENTRA_ID_AUTH_CODE_REDIRECT_RESPONSE_BODY_SCHEMA } from '@ukef/dtfs2-common/schemas';
import { generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { asPartiallyLoggedInUserSession } from '@tfm-ui/helpers/express-session';
import { LoginService } from '@tfm-ui/services/login.service';
import { UserSessionService } from '@tfm-ui/services/user-session.service';

export class LoginController {
  /**
   * Handles the login process for the user.
   *
   * This method checks if the user is already logged in by inspecting the session.
   * If the user is logged in, they are redirected to the '/deals' page.
   * If the user is not logged in, it retrieves the authentication code URL and
   * creates a partially logged-in session before redirecting the user to the authentication URL.
   *
   * @param req - The HTTP request object.
   * @param res - The HTTP response object.
   * @returns - A promise that resolves when the login process is complete.
   */
  public static getLogin = async (req: Request, res: Response) => {
    try {
      // TODO: This validation is legacy code, and can be improved
      if (req.session?.user) {
        // User is already logged in.
        return res.redirect('/home');
      }

      const { authCodeUrl, authCodeUrlRequest } = await LoginService.getAuthCodeUrl({ successRedirect: req.originalUrl });

      UserSessionService.createPartiallyLoggedInSession({ session: req.session, authCodeUrlRequest });

      return res.redirect(authCodeUrl);
    } catch (error) {
      console.error('Unable to login TFM user %o', error);
      return res.render('_partials/problem-with-service.njk');
    }
  };

  /**
   * Handles the SSO redirect from the SSO authority (Microsoft Entra).
   * The SSO authority redirects the user to this endpoint after successful login,
   * we render a form with hidden fields that is then auto-submitted.
   * @param req - The request object containing the payload from the SSO authority.
   * @param res - The response object used to render the form.
   * @returns - A promise that resolves when the operation is complete.
   */
  public static postSsoRedirect(req: CustomExpressRequest<{ reqBody: EntraIdAuthCodeRedirectResponseBody }>, res: Response) {
    const { body: payload } = req;

    if (!isVerifiedPayload({ payload, template: ENTRA_ID_AUTH_CODE_REDIRECT_RESPONSE_BODY_SCHEMA })) {
      console.error('Invalid payload from SSO redirect');
      throw new InvalidPayloadError('Invalid payload from SSO redirect');
    }

    const { code, client_info: clientInfo, state, session_state: sessionState } = req.body;

    return res.render('auth/accept-sso-redirect.njk', { code, clientInfo, state, sessionState });
  }

  /**
   * Handles the SSO redirect form submission.
   *
   * This method processes the SSO redirect form, verifies the payload, and logs in the user.
   * A repeated callback can arrive after a successful login has removed session.loginData.
   * If the existing TFM session token is valid, redirects home without processing the callback again.
   * If invalid, clears the logged-in data and processes the callback if loginData is still present;
   * otherwise, redirects to the start of login. Validation failures render the problem page.
   * If the payload is invalid, it throws an `InvalidPayloadError`.
   * On successful login, it redirects the user to the specified URL or the home page.
   * In case of an error, it logs the error and renders a problem with service page.
   *
   * @param req - The request object containing the form data and session.
   * @param res - The response object used to redirect or render a page.
   * @returns - A promise that resolves when the operation is complete.
   */
  public static handleSsoRedirectForm = async (req: HandleSsoRedirectFormUiRequest, res: Response) => {
    try {
      const { body, session } = req;

      /**
       * If the user is already logged in and has a valid TFM session token, redirect to the home page.
       * If the token is invalid, clear the logged-in session data.
       * If there is no loginData in the session, redirect to the start of login.
       */
      if (session.user && session.userToken) {
        if (await LoginService.validateTfmToken(session.userToken)) {
          return res.redirect('/home');
        }

        console.info('TFM session token is no longer valid');

        delete session.user;
        delete session.userToken;

        if (!session.loginData) {
          return res.redirect('/');
        }
      }

      const partiallyLoggedInSession = asPartiallyLoggedInUserSession(session);
      const auditDetails = generateSystemAuditDetails();

      if (!isVerifiedPayload({ payload: body, template: ENTRA_ID_AUTH_CODE_REDIRECT_RESPONSE_BODY_SCHEMA })) {
        throw new InvalidPayloadError('Invalid payload from SSO redirect');
      }

      const { successRedirect, user, token } = await LoginService.handleSsoRedirectForm({
        authCodeResponse: body,
        originalAuthCodeUrlRequest: partiallyLoggedInSession.loginData.authCodeUrlRequest,
        auditDetails,
      });

      UserSessionService.createLoggedInSession({ session, user, userToken: token });

      const url = successRedirect ?? '/';
      return res.redirect(url);
    } catch (error) {
      console.error('Unable to redirect the user after login %o', error);
      return res.render('_partials/problem-with-service.njk');
    }
  };

  /**
   * Handles the logout process for the user.
   *
   * This method logs out the user from the Trade Finance Manager (TFM) application.
   * It destroys the user's session and redirects them to a page they won't
   * automattically be re-logged-in from.
   *
   * @param req - The HTTP request object.
   * @param res - The HTTP response object.
   */
  public static getLogout = (req: Request, res: Response) => {
    if (!req.session?.user) {
      console.info('Re-directing user to TFM SSO login');
      return res.redirect('/');
    }

    console.info('Logging out TFM user %s', req.session.user._id);

    req.session.destroy(() => {
      res.render('user-logged-out.njk');
    });

    return false;
  };
}
