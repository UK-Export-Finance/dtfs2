import { GetAuthCodeUrlParams, GetAuthCodeUrlResponse, HandleSsoRedirectFormRequest, HandleSsoRedirectFormResponse } from '@ukef/dtfs2-common';
import * as api from '@tfm-ui/api';

export class LoginService {
  /**
   * Checks the existing TFM session token with the TFM API.
   * Returns false for an invalid token and throws if validation cannot be completed.
   * @param token - The TFM bearer token issued after login.
   * @returns Whether the token is valid.
   */
  public static validateTfmToken = async (token: string): Promise<boolean> => {
    return await api.validateTfmToken(token);
  };

  /**
   * Gets the URL to redirect the user to in order to log in.
   */
  public static getAuthCodeUrl = async ({ successRedirect }: GetAuthCodeUrlParams): Promise<GetAuthCodeUrlResponse> => {
    return await api.getAuthCodeUrl({ successRedirect });
  };

  public static handleSsoRedirectForm = async ({
    authCodeResponse,
    originalAuthCodeUrlRequest,
    auditDetails,
  }: HandleSsoRedirectFormRequest): Promise<HandleSsoRedirectFormResponse> => {
    return await api.handleSsoRedirectForm({ authCodeResponse, originalAuthCodeUrlRequest, auditDetails });
  };
}
