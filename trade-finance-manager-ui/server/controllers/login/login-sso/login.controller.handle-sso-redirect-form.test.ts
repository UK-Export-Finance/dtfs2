import { anAuthorisationCodeRequest, anEntraIdAuthCodeRedirectResponseBody } from '@ukef/dtfs2-common/test-helpers';
import httpMocks, { MockRequest, MockResponse } from 'node-mocks-http';
import {
  AuditDetails,
  HandleSsoRedirectFormResponse,
  HandleSsoRedirectFormUiRequest,
  InvalidPayloadError,
  UserPartialLoginDataNotDefinedError,
} from '@ukef/dtfs2-common';
import { Cookie, Session, SessionData } from 'express-session';
import { Response } from 'express';
import { generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { LoginController } from './login.controller';
import { aHandleSsoRedirectFormResponse, aTfmSessionUser } from '../../../../test-helpers';
import { PartiallyLoggedInUserSessionData } from '../../../types/express-session';
import { UserSessionService } from '../../../services/user-session.service';
import { LoginService } from '../../../services/login.service';

jest.mock('../../../services/login.service', () => ({
  LoginService: {
    handleSsoRedirectForm: jest.fn(),
    validateTfmToken: jest.fn(),
  },
}));

jest.mock('../../../services/user-session.service', () => ({
  UserSessionService: {
    createLoggedInSession: jest.fn(),
  },
}));

function aSession(sessionData: Partial<SessionData>): Session & Partial<SessionData> {
  return {
    ...sessionData,
    id: 'mock-id',
    cookie: {} as Cookie,
    regenerate: jest.fn(),
    destroy: jest.fn(),
    reload: jest.fn(),
    save: jest.fn(),
    touch: jest.fn(),
    resetMaxAge: jest.fn(),
  };
}

describe('controllers - login (sso)', () => {
  describe('handleSsoRedirectForm', () => {
    const handleSsoRedirectFormMock = jest.mocked(LoginService.handleSsoRedirectForm);
    const validateTfmTokenMock = jest.mocked(LoginService.validateTfmToken);
    const createLoggedInSessionMock = jest.mocked(UserSessionService.createLoggedInSession);
    const consoleErrorMock = jest.fn();
    console.error = consoleErrorMock;

    let res: MockResponse<Response>;
    let req: MockRequest<HandleSsoRedirectFormUiRequest>;

    beforeEach(() => {
      jest.resetAllMocks();
      validateTfmTokenMock.mockResolvedValue(true);
    });

    describe('when the user does not have an active partially logged in session', () => {
      describe.each<{ description: string; session: Partial<SessionData> }>([
        {
          description: 'no user data',
          session: {},
        },
        {
          description: 'user data without a token',
          session: {
            user: aTfmSessionUser(),
          },
        },
        {
          description: 'a token without user data',
          session: {
            userToken: 'token',
          },
        },
      ])('when the session has $description', ({ session }) => {
        beforeEach(() => {
          ({ req, res } = getHttpMocks({
            session: aSession(session),
            body: aValidRequestBody(),
          }));
        });

        it('should log an error', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', expect.any(UserPartialLoginDataNotDefinedError));
        });

        it('should render the problem with service page', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
        });
      });
    });

    describe('when the user is already logged in', () => {
      it('should redirect to /home without processing the callback when there is no login data', async () => {
        // Arrange
        const session = aSession({
          user: aTfmSessionUser(),
          userToken: 'token',
        });
        const regenerateMock = jest.spyOn(session, 'regenerate');

        ({ req, res } = getHttpMocks({ session, body: aValidRequestBody() }));

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(res._getRedirectUrl()).toEqual('/home');
        expect(validateTfmTokenMock).toHaveBeenCalledWith('token');
        expect(regenerateMock).not.toHaveBeenCalled();
        expect(handleSsoRedirectFormMock).not.toHaveBeenCalled();
        expect(createLoggedInSessionMock).not.toHaveBeenCalled();
        expect(consoleErrorMock).not.toHaveBeenCalled();
      });

      it('should finish a pending login and use its requested redirect when the existing token is valid', async () => {
        // Arrange
        const authCodeUrlRequest = anAuthorisationCodeRequest();

        const session = aSession({
          user: aTfmSessionUser(),
          userToken: 'token',
          loginData: { authCodeUrlRequest },
        });
        const regenerateMock = jest.spyOn(session, 'regenerate');

        const body = aValidRequestBody();

        const response = { ...aHandleSsoRedirectFormResponse(), successRedirect: '/requested-page' };
        handleSsoRedirectFormMock.mockResolvedValueOnce(response);
        ({ req, res } = getHttpMocks({ session, body }));

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        const expectedSSORedirectFormBody = {
          authCodeResponse: body,
          originalAuthCodeUrlRequest: authCodeUrlRequest,
          auditDetails: expect.objectContaining(generateSystemAuditDetails()) as AuditDetails,
        };

        expect(regenerateMock).not.toHaveBeenCalled();

        expect(handleSsoRedirectFormMock).toHaveBeenCalledWith(expectedSSORedirectFormBody);

        expect(createLoggedInSessionMock).toHaveBeenCalledWith({ session, user: response.user, userToken: response.token });

        expect(res._getRedirectUrl()).toEqual('/requested-page');
      });

      it('should regenerate the session and restart login when the token is invalid and there is no login data', async () => {
        // Arrange
        validateTfmTokenMock.mockResolvedValueOnce(false);

        const session = Object.assign(aSession({ user: aTfmSessionUser(), userToken: 'expired-token' }), { commissionRate: '1.234' });

        const newSession = aSession({});
        ({ req, res } = getHttpMocks({ session, body: aValidRequestBody() }));

        const regenerateMock = jest.spyOn(session, 'regenerate').mockImplementation((callback) => {
          req.session = newSession;
          callback(null);
          return session;
        });

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(regenerateMock).toHaveBeenCalledTimes(1);
        expect(req.session).toBe(newSession);
        expect(req.session.user).toBeUndefined();
        expect(req.session.userToken).toBeUndefined();
        expect(req.session).not.toHaveProperty('commissionRate');
        expect(res._getRedirectUrl()).toEqual('/');
        expect(handleSsoRedirectFormMock).not.toHaveBeenCalled();
        expect(createLoggedInSessionMock).not.toHaveBeenCalled();
      });

      it('should preserve only pending login data when regenerating an invalid session', async () => {
        // Arrange
        validateTfmTokenMock.mockResolvedValueOnce(false);

        const authCodeUrlRequest = anAuthorisationCodeRequest();

        const session = Object.assign(
          aSession({
            user: aTfmSessionUser(),
            userToken: 'expired-token',
            loginData: { authCodeUrlRequest },
            checkedCheckboxIds: { stale: true },
          }),
          { commissionRate: '1.234' },
        );
        const newSession = aSession({});
        const body = aValidRequestBody();

        const response = { ...aHandleSsoRedirectFormResponse(), successRedirect: '/requested-page' };

        handleSsoRedirectFormMock.mockResolvedValueOnce(response);

        ({ req, res } = getHttpMocks({ session, body }));

        const regenerateMock = jest.spyOn(session, 'regenerate').mockImplementation((callback) => {
          req.session = newSession;
          callback(null);
          return session;
        });

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        const expectedSSORedirectFormBody = {
          authCodeResponse: body,
          originalAuthCodeUrlRequest: authCodeUrlRequest,
          auditDetails: expect.objectContaining(generateSystemAuditDetails()) as AuditDetails,
        };

        expect(regenerateMock).toHaveBeenCalledTimes(1);
        expect(req.session).toBe(newSession);
        expect(newSession.loginData).toEqual({ authCodeUrlRequest });
        expect(newSession.user).toBeUndefined();
        expect(newSession.userToken).toBeUndefined();
        expect(newSession.checkedCheckboxIds).toBeUndefined();
        expect(newSession).not.toHaveProperty('commissionRate');
        expect(handleSsoRedirectFormMock).toHaveBeenCalledWith(expectedSSORedirectFormBody);
        expect(createLoggedInSessionMock).toHaveBeenCalledWith({ session: newSession, user: response.user, userToken: response.token });
        expect(res._getRedirectUrl()).toEqual('/requested-page');
      });

      it('should render an error if session regeneration fails', async () => {
        // Arrange
        const error = new Error('Unable to regenerate session');

        validateTfmTokenMock.mockResolvedValueOnce(false);

        const session = aSession({
          user: aTfmSessionUser(),
          userToken: 'expired-token',
          loginData: { authCodeUrlRequest: anAuthorisationCodeRequest() },
        });

        ({ req, res } = getHttpMocks({ session, body: aValidRequestBody() }));

        jest.spyOn(session, 'regenerate').mockImplementation((callback) => {
          callback(error);
          return session;
        });

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', error);
        expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
        expect(handleSsoRedirectFormMock).not.toHaveBeenCalled();
        expect(createLoggedInSessionMock).not.toHaveBeenCalled();
      });

      it('should render an error without clearing the session if token validation fails', async () => {
        // Arrange
        const error = new Error('Token validation unavailable');

        validateTfmTokenMock.mockRejectedValueOnce(error);

        const session = aSession({ user: aTfmSessionUser(), userToken: 'token' });

        ({ req, res } = getHttpMocks({ session, body: aValidRequestBody() }));

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
        expect(session.userToken).toEqual('token');
        expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', error);
      });

      it('should accept a repeated callback after successful login has removed loginData', async () => {
        // Arrange
        const { UserSessionService: actualUserSessionService } =
          jest.requireActual<typeof import('../../../services/user-session.service')>('../../../services/user-session.service');

        createLoggedInSessionMock.mockImplementationOnce(actualUserSessionService.createLoggedInSession);

        const response = aHandleSsoRedirectFormResponse();
        handleSsoRedirectFormMock.mockResolvedValueOnce(response);

        const session = aSession({ loginData: { authCodeUrlRequest: anAuthorisationCodeRequest() } });
        const body = aValidRequestBody();
        ({ req, res } = getHttpMocks({ session, body }));

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(res._getRedirectUrl()).toEqual(response.successRedirect ?? '/');
        expect(session.loginData).toBeUndefined();
        expect(session.user).toEqual(response.user);
        expect(session.userToken).toEqual(response.token);

        ({ req, res } = getHttpMocks({ session, body }));

        // Act
        await LoginController.handleSsoRedirectForm(req, res);

        // Assert
        expect(res._getRedirectUrl()).toEqual('/home');
        expect(handleSsoRedirectFormMock).toHaveBeenCalledTimes(1);
        expect(createLoggedInSessionMock).toHaveBeenCalledTimes(1);
        expect(session.user).toEqual(response.user);
        expect(session.userToken).toEqual(response.token);
        expect(consoleErrorMock).not.toHaveBeenCalled();
      });
    });

    describe('when the user has an active partially logged in session', () => {
      let validSession: PartiallyLoggedInUserSessionData;

      beforeEach(() => {
        validSession = {
          loginData: {
            authCodeUrlRequest: anAuthorisationCodeRequest(),
          },
        };
      });

      describe('when the payload is not verified', () => {
        beforeEach(() => {
          ({ req, res } = getHttpMocks({
            session: aSession(validSession),
            body: { invalidBody: 'invalid-body' } as unknown as HandleSsoRedirectFormUiRequest['body'],
          }));
        });

        it('should log an error', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', expect.any(InvalidPayloadError));
        });

        it('should render the problem with service page', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
        });
      });

      describe('when the payload is verified', () => {
        beforeEach(() => {
          ({ req, res } = getHttpMocks({
            session: aSession(validSession),
            body: aValidRequestBody(),
          }));
        });

        it('should call loginService.handleSsoRedirectForm with the correct parameters', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(handleSsoRedirectFormMock).toHaveBeenCalledWith({
            authCodeResponse: req.body,
            originalAuthCodeUrlRequest: validSession.loginData.authCodeUrlRequest,
            auditDetails: expect.objectContaining(generateSystemAuditDetails()) as AuditDetails,
          });
        });

        it('should call loginService.handleSsoRedirectForm once', async () => {
          await LoginController.handleSsoRedirectForm(req, res);

          expect(handleSsoRedirectFormMock).toHaveBeenCalledTimes(1);
        });

        describe('when loginService.handleSsoRedirectForm returns an error', () => {
          let thrownError: Error;

          beforeEach(() => {
            thrownError = new Error('handleSsoRedirectForm error');
            handleSsoRedirectFormMock.mockRejectedValueOnce(thrownError);
          });

          it('should log an error', async () => {
            await LoginController.handleSsoRedirectForm(req, res);

            expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', thrownError);
            expect(consoleErrorMock).toHaveBeenCalledWith('Unable to redirect the user after login %o', thrownError);
          });

          it('should render the problem with service page', async () => {
            await LoginController.handleSsoRedirectForm(req, res);

            expect(res._getRenderView()).toEqual('_partials/problem-with-service.njk');
          });
        });

        describe('when loginService.handleSsoRedirectForm resolves', () => {
          describe('when the success redirect parameter is not set', () => {
            let handleSsoRedirectFormResponse: HandleSsoRedirectFormResponse;

            beforeEach(() => {
              handleSsoRedirectFormResponse = aHandleSsoRedirectFormResponse();
              delete handleSsoRedirectFormResponse.successRedirect;
              handleSsoRedirectFormMock.mockResolvedValueOnce(handleSsoRedirectFormResponse);
            });

            it('should update the session', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(createLoggedInSessionMock).toHaveBeenCalledWith({
                session: req.session,
                user: handleSsoRedirectFormResponse.user,
                userToken: handleSsoRedirectFormResponse.token,
              });
            });

            it('should update the session once', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(createLoggedInSessionMock).toHaveBeenCalledTimes(1);
            });

            it('should redirect to the home page', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(res._getRedirectUrl()).toEqual('/');
            });
          });

          describe('when the success redirect parameter is set', () => {
            let handleSsoRedirectFormResponse: HandleSsoRedirectFormResponse;

            beforeEach(() => {
              handleSsoRedirectFormResponse = aHandleSsoRedirectFormResponse();
              handleSsoRedirectFormMock.mockResolvedValueOnce(handleSsoRedirectFormResponse);
            });

            it('should update the session', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(createLoggedInSessionMock).toHaveBeenCalledWith({
                session: req.session,
                user: handleSsoRedirectFormResponse.user,
                userToken: handleSsoRedirectFormResponse.token,
              });
            });

            it('should update the session once', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(createLoggedInSessionMock).toHaveBeenCalledTimes(1);
            });

            it('should redirect to the success redirect parameter', async () => {
              await LoginController.handleSsoRedirectForm(req, res);

              expect(res._getRedirectUrl()).toEqual(handleSsoRedirectFormResponse.successRedirect);
            });
          });
        });
      });
    });

    function getHttpMocks({ session, body }: { session: Session & Partial<SessionData>; body: HandleSsoRedirectFormUiRequest['body'] }) {
      return httpMocks.createMocks<HandleSsoRedirectFormUiRequest>({
        session,
        body,
      });
    }

    function aValidRequestBody(): HandleSsoRedirectFormUiRequest['body'] {
      return anEntraIdAuthCodeRedirectResponseBody();
    }
  });
});
