import { Response } from 'express';
import { CustomExpressRequest, isDealMIA } from '@ukef/dtfs2-common';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { asUserSession } from '@tfm-ui/helpers/express-session';
import { ReasonForCancellingViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { validateReasonForCancelling } from './validation/validate-reason-for-cancelling';
import { getPreviousPageUrlForCancellationFlow } from './helpers/get-previous-page-url';

export type GetReasonForCancellingRequest = CustomExpressRequest<{ params: { _id: string }; query: { status?: string } }>;
export type PostReasonForCancellingRequest = CustomExpressRequest<{ params: { _id: string }; query: { status?: string }; reqBody: { reason: string } }>;

const defaultPreviousPage = '/deal';

/**
 * controller to get the reason for cancelling page
 *
 * @param req - The express request
 * @param res - The express response
 */
export const getReasonForCancelling = async (req: GetReasonForCancellingRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    const cancellation = await api.getDealCancellation(_id, userToken);

    let dealAction = 'Cancel deal';
    let pageTitle = 'Cancellation - Reason for cancelling';
    let reasonHeading = 'Reason for cancelling deal (optional)';

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      dealAction = 'Abandon deal';
      pageTitle = 'Abandonment - Reason for abandoning';
      reasonHeading = 'Reason for abandoning deal (optional)';
    }

    const reasonForCancellingViewModel: ReasonForCancellingViewModel = {
      dealAction,
      pageTitle,
      reasonHeading,
      activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
      user,
      ukefDealId: deal.dealSnapshot.details.ukefDealId,
      dealId: _id,
      reasonForCancelling: cancellation?.reason,
      previousPage: getPreviousPageUrlForCancellationFlow(_id, defaultPreviousPage, status),
    };
    return res.render('case/cancellation/reason-for-cancelling.njk', reasonForCancellingViewModel);
  } catch (error) {
    console.error('Error getting reason for cancelling', error);
    return res.render('_partials/problem-with-service.njk');
  }
};

/**
 * controller to update the reason for cancelling
 *
 * @param req - The express request
 * @param res - The express response
 */
export const postReasonForCancelling = async (req: PostReasonForCancellingRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
  const { reason } = req.body;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    const validationErrors = validateReasonForCancelling(reason);

    const formHasErrors = validationErrors.errorSummary.length !== 0;

    if (formHasErrors) {
      let dealAction = 'Cancel deal';
      let pageTitle = 'Cancellation - Reason for cancelling';
      let reasonHeading = 'Reason for cancelling deal (optional)';

      if (isDealMIA(deal.dealSnapshot.submissionType)) {
        dealAction = 'Abandon deal';
        pageTitle = 'Abandonment - Reason for abandoning';
        reasonHeading = 'Reason for abandoning deal (optional)';
      }

      const reasonForCancellingViewModel: ReasonForCancellingViewModel = {
        dealAction,
        pageTitle,
        reasonHeading,
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user,
        ukefDealId: deal.dealSnapshot.details.ukefDealId,
        dealId: _id,
        errors: validationErrors,
        reasonForCancelling: reason,
        previousPage: getPreviousPageUrlForCancellationFlow(_id, defaultPreviousPage, status),
      };

      return res.render('case/cancellation/reason-for-cancelling.njk', reasonForCancellingViewModel);
    }

    await api.updateDealCancellation(_id, { reason }, userToken);

    return res.redirect(`/case/${_id}/cancellation/bank-request-date`);
  } catch (error) {
    console.error('Error updating reason for cancelling', error);
    return res.render('_partials/problem-with-service.njk');
  }
};
