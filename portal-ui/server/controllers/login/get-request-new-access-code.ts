import { Response } from 'express';
import { CustomExpressRequest, sanitiseErrorForLogging } from '@ukef/dtfs2-common';
import * as api from '../../api';
import { getNextAccessCodePage } from '../../helpers/getNextAccessCodePage';

type SendSignInOtpResponse = { data: { numberOfSignInOtpAttemptsRemaining: number } };
type GetRequestNewAccessCodePageSession = { userToken: string; numberOfSignInOtpAttemptsRemaining?: number };
export type GetNewAccessCodePageRequest = CustomExpressRequest<Record<string, never>> & {
  session: GetRequestNewAccessCodePageSession;
};

/**
 * Controller to get the new access code page
 * @param req - the request object
 * @param res - the response object
 */
export const requestNewAccessCode = async (req: GetNewAccessCodePageRequest, res: Response) => {
  const {
    session: { userToken },
  } = req;

  try {
    const {
      data: { numberOfSignInOtpAttemptsRemaining: attemptsLeft },
    } = (await api.sendSignInOTP(userToken)) as SendSignInOtpResponse;

    // Persisting -1 session is required by the next page to render correctly and as a security gate.
    // The API returns -1 when the account has been suspended (user blocked in DB and suspension email sent).
    if (attemptsLeft >= -1) {
      req.session.numberOfSignInOtpAttemptsRemaining = attemptsLeft;
      const nextAccessCodePage = getNextAccessCodePage(attemptsLeft);

      return res.redirect(nextAccessCodePage);
    }

    console.error('Error requesting new access code: attemptsLeft is not >= -1, value received: %s', attemptsLeft);

    return res.render('_partials/problem-with-service.njk');
  } catch (error) {
    console.error('Error requesting new access code: %o', sanitiseErrorForLogging(error));

    return res.render('_partials/problem-with-service.njk');
  }
};
