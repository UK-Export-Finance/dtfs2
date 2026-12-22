import { Request, Response } from 'express';
import {
  CustomExpressRequest,
  EntraIdAuthCodeRedirectResponseBody,
  HandleSsoRedirectFormUiRequest,
  InvalidPayloadError,
  sanitiseErrorForLogging,
} from '@ukef/dtfs2-common';
import { isVerifiedPayload } from '@ukef/dtfs2-common/payload-verification';
import { ENTRA_ID_AUTH_CODE_REDIRECT_RESPONSE_BODY_SCHEMA } from '@ukef/dtfs2-common/schemas';
import { generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { asPartiallyLoggedInUserSession } from '../../../helpers/express-session';
import { LoginService } from '../../../services/login.service';
import { UserSessionService } from '../../../services/user-session.service';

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
      console.error('Unable to login TFM user %o', sanitiseErrorForLogging(error));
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
   * Checks the saved session before continuing the sign-in process.
   *
   * The session can contain two different kinds of sign-in information:
   * - `user` and `userToken` identify the person currently signed in.
   * - `loginData` stores the authorization request for a sign-in that has already started.
   *
   * A valid token with no `loginData` means there is no new sign-in to finish, so the existing
   * session can be used. If `loginData` is present, continue that sign-in instead of sending the
   * user to the home page; its saved authorization request is needed to finish sign-in and retain
   * the destination originally requested.
   *
   * If the existing token is invalid, create a fresh session rather than only deleting the user
   * and token fields. This also removes unrelated values left in the old session, such as a
   * commission rate entered during another workflow. Save `loginData` first and restore only that
   * value afterward, because it is the one piece of old session data needed to finish a sign-in
   * already in progress. Express replaces `req.session` when it creates the fresh session, so the
   * local `session` variable must then be updated to point at the replacement.
   *
   * If there is no saved sign-in request to restore, return to the start of sign-in. Errors while
   * validating the token or creating the new session are logged and show the service problem page.
   *
   * @param req - The request object containing the form data and session.
   * @param res - The response object used to redirect or render a page.
   * @returns - A promise that resolves when the operation is complete.
   */
  public static handleSsoRedirectForm = async (req: HandleSsoRedirectFormUiRequest, res: Response) => {
    try {
      const { body } = req;
      let { session } = req;

      if (session.user && session.userToken) {
        // Check the saved token with the API before deciding whether the existing sign-in is usable.
        const isTokenValid = await LoginService.validateTfmToken(session.userToken);

        // A saved sign-in request means the user is in the middle of a new sign-in.
        if (isTokenValid && !session.loginData) {
          return res.redirect('/home');
        }

        /**
         * if the token is not valid anymore,
         * the session needs to be regenerated to remove old data and start fresh.
         * session.regenerate() will create a new session and replace req.session with it.
         */
        if (!isTokenValid) {
          console.info('TFM session token is no longer valid - regenerating session');

          // Keep the authorization request temporarily; regenerating deletes all old session data.
          const pendingLoginData = session.loginData;

          await new Promise<void>((resolve, reject) => {
            session.regenerate((error) => {
              if (error) {
                reject(error);
                return;
              }

              resolve();
            });
          });

          // Express has replaced req.session with the new, empty session.
          session = req.session;

          // Restore only the sign-in data needed to finish the request already in progress.
          if (pendingLoginData) {
            session.loginData = pendingLoginData;
          } else {
            return res.redirect('/');
          }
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
      console.error('Unable to redirect the user after login %o', sanitiseErrorForLogging(error));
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
