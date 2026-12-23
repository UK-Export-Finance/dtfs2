import { isTfmSsoFeatureFlagEnabled } from '@ukef/dtfs2-common';
import { Request, Response } from 'express';
import httpMocks from 'node-mocks-http';
import { asPartiallyLoggedInUserSession } from '../helpers/express-session';
import { aRequestSession } from '../../test-helpers';
import { validateUser } from './user-validation';
import { LoginController } from '../controllers/login/login-sso/login.controller';
import { LoginService } from '../services/login.service';

// Mock the isTfmSsoFeatureFlagEnabled function to control SSO feature flag in tests
jest.mock('@ukef/dtfs2-common', (): typeof import('@ukef/dtfs2-common') => ({
  ...jest.requireActual('@ukef/dtfs2-common'),
  isTfmSsoFeatureFlagEnabled: jest.fn(),
}));

jest.mock('../controllers/login/login-sso/login.controller', () => ({
  LoginController: {
    getLogin: jest.fn(),
  },
}));

jest.mock('../services/login.service', () => ({
  LoginService: {
    validateTfmToken: jest.fn(),
  },
}));

describe('validateUser', () => {
  let res: httpMocks.MockResponse<Response>;
  let req: httpMocks.MockRequest<Request>;
  let next: jest.Mock;

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('when there is a logged in user session', () => {
    beforeEach(() => {
      ({ req, res } = httpMocks.createMocks({ session: aRequestSession() }));
      next = jest.fn();
    });

    it('should call next', async () => {
      jest.mocked(LoginService.validateTfmToken).mockResolvedValueOnce(true);

      // Act
      await validateUser(req, res, next);

      // Assert
      expect(next).toHaveBeenCalled();
    });

    it.each([true, false])('should restart login after regenerating a rejected session when SSO enabled is %s', async (ssoEnabled) => {
      // Arrange
      req.originalUrl = '/deals/0?search=test';
      jest.mocked(isTfmSsoFeatureFlagEnabled).mockReturnValue(ssoEnabled);
      jest.mocked(LoginService.validateTfmToken).mockResolvedValueOnce(false);

      const regenerateMock = jest.fn<Request['session'], [callback: (error?: Error) => void]>().mockImplementation((callback) => {
        delete req.session.user;
        delete req.session.userToken;
        callback();
        return req.session;
      });

      req.session.regenerate = regenerateMock;

      // Act
      await validateUser(req, res, next);

      // Assert
      expect(regenerateMock).toHaveBeenCalledTimes(1);
      expect(next).not.toHaveBeenCalled();

      if (ssoEnabled) {
        expect(LoginController.getLogin).toHaveBeenCalledWith(req, res);
      } else {
        expect(res._getRedirectUrl()).toEqual('/');
      }
    });

    it.each(['POST', 'PUT'])('should redirect a rejected %s request to the root login path', async (method) => {
      // Arrange
      req.method = method;
      req.originalUrl = '/utilisation-reports/1/add-payment';

      jest.mocked(isTfmSsoFeatureFlagEnabled).mockReturnValue(true);
      jest.mocked(LoginService.validateTfmToken).mockResolvedValueOnce(false);

      const regenerateMock = jest.fn<Request['session'], [callback: (error?: Error) => void]>().mockImplementation((callback) => {
        delete req.session.user;
        delete req.session.userToken;
        callback();
        return req.session;
      });

      req.session.regenerate = regenerateMock;

      // Act
      await validateUser(req, res, next);

      // Assert
      expect(regenerateMock).toHaveBeenCalledTimes(1);
      expect(res._getRedirectUrl()).toEqual('/');
      expect(LoginController.getLogin).not.toHaveBeenCalled();
      expect(next).not.toHaveBeenCalled();
    });

    it('should pass session regeneration errors to next', async () => {
      // Arrange
      const error = new Error('Session regeneration failed');
      jest.mocked(LoginService.validateTfmToken).mockResolvedValueOnce(false);

      req.session.regenerate = jest.fn<Request['session'], [callback: (regenerationError?: Error) => void]>().mockImplementation((callback) => {
        callback(error);
        return req.session;
      });
      const consoleError = jest.spyOn(console, 'error').mockImplementation();

      // Act
      await validateUser(req, res, next);

      // Assert
      expect(next).toHaveBeenCalledWith(error);
      expect(LoginController.getLogin).not.toHaveBeenCalled();
      consoleError.mockRestore();
    });

    it('should pass token validation errors to next without restarting login', async () => {
      // Arrange
      const error = new Error('Token validation timed out');
      const regenerateMock = jest.fn();
      req.session.regenerate = regenerateMock;
      jest.mocked(isTfmSsoFeatureFlagEnabled).mockReturnValue(true);
      jest.mocked(LoginService.validateTfmToken).mockRejectedValueOnce(error);
      const consoleError = jest.spyOn(console, 'error').mockImplementation();

      // Act
      await validateUser(req, res, next);

      // Assert
      expect(next).toHaveBeenCalledWith(error);
      expect(regenerateMock).not.toHaveBeenCalled();
      expect(LoginController.getLogin).not.toHaveBeenCalled();
      expect(res._getRedirectUrl()).toBe('');
      consoleError.mockRestore();
    });
  });

  const noLoggedInUserSessionTestCases = [
    { description: 'when there is a partially logged in user session', session: asPartiallyLoggedInUserSession },
    { description: 'when there is no user session', session: undefined },
  ];

  describe('when there is no logged in user session', () => {
    describe('when SSO is enabled', () => {
      let getLoginMock: jest.Mock;

      beforeEach(() => {
        jest.mocked(isTfmSsoFeatureFlagEnabled).mockReturnValue(true);
        getLoginMock = jest.mocked(LoginController.getLogin);
      });

      describe.each(noLoggedInUserSessionTestCases)('when $description', (session) => {
        beforeEach(() => {
          ({ req, res } = httpMocks.createMocks({ session }));
          next = jest.fn();
        });

        it('should call LoginController.getLogin with the request and response objects', async () => {
          // Act
          await validateUser(req, res, next);

          // Assert
          expect(getLoginMock).toHaveBeenCalledWith(req, res);
        });

        it('should redirect an unauthenticated POST request to the root login path', async () => {
          // Arrange
          req.method = 'POST';
          req.originalUrl = '/utilisation-reports/1/add-payment';

          // Act
          await validateUser(req, res, next);

          // Assert
          expect(res._getRedirectUrl()).toEqual('/');
          expect(getLoginMock).not.toHaveBeenCalled();
          expect(next).not.toHaveBeenCalled();
        });
      });
    });

    describe('when SSO is disabled', () => {
      beforeEach(() => {
        jest.mocked(isTfmSsoFeatureFlagEnabled).mockReturnValue(false);
      });

      describe.each(noLoggedInUserSessionTestCases)('when $description', (session) => {
        beforeEach(() => {
          ({ req, res } = httpMocks.createMocks({ session }));
          next = jest.fn();
        });
        it('should redirect to "/"', async () => {
          // Arrange

          // Act
          await validateUser(req, res, next);

          // Assert
          expect(res._getRedirectUrl()).toEqual('/');
        });
      });
    });
  });
});
