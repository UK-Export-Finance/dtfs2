import { isTfmSsoFeatureFlagEnabled } from '@ukef/dtfs2-common';
import { Request, Response, NextFunction } from 'express';
import { LoginController } from '../controllers/login/login-sso/login.controller';
import { LoginService } from '../services/login.service';

/**
 * Middleware to validate the user session
 * @param req Request object
 * @param res Response object
 * @param next Next function
 */
export const validateUser = async (req: Request, res: Response, next: NextFunction) => {
  // This try catch is added due to the function being async
  // it does not modify the prior synchronous behaviour of this middleware
  try {
    if (req.session.user) {
      /**
       * Check if the user's token is valid
       * token should be valid and not expired
       */
      const isTokenValid = req.session.userToken ? await LoginService.validateTfmToken(req.session.userToken) : false;

      // If the token is valid, proceed to the next middleware
      if (isTokenValid) {
        return next();
      }

      /**
       * if token is invalid,
       * the session should be regenerated to clear any existing user data
       * this ensures that any stale or invalid session data is cleared
       * On SSO, user will be redirected to the login page to re-authenticate
       */
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    if (isTfmSsoFeatureFlagEnabled() && req.method === 'GET') {
      return await LoginController.getLogin(req, res);
    }

    return res.redirect('/');
  } catch (error) {
    console.error('Unable to validate user: %o', error);
    return next(error);
  }
};
