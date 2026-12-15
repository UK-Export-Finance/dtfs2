import { Response } from 'express';
import { CustomExpressRequest, FLASH_TYPES, isDealMIA } from '@ukef/dtfs2-common';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { asUserSession } from '@tfm-ui/helpers/express-session';
import { isDealCancellationInDraft } from '@tfm-ui/controllers/helpers/deal-cancellation-enabled.helper';
import api from '@tfm-ui/api';
import { CheckDetailsViewModel } from '@tfm-ui/types/view-models';

export type GetDealCancellationDetailsRequest = CustomExpressRequest<{ params: { _id: string } }>;
export type PostDealCancellationDetailsRequest = CustomExpressRequest<{
  params: { _id: string };
  reqBody: { reason: string; effectiveFrom: string | undefined; bankRequestDate: string };
}>;

/**
 * controller to get deal cancellation details
 *
 * @param req - The express request
 * @param res - The express response
 */
export const getDealCancellationDetails = async (req: GetDealCancellationDetailsRequest, res: Response) => {
  const { _id } = req.params;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    const cancellation = await api.getDealCancellation(_id, userToken);

    if (!isDealCancellationInDraft(cancellation.status)) {
      return res.redirect(`/case/${_id}/deal`);
    }

    let dealAction = 'Cancel deal';
    let pageTitle = 'Check details before cancelling deal';
    let reasonHeading = 'Reason for cancelling deal';
    let warningText = 'When you cancel the deal it cannot be undone';
    let previousPage = `/case/${_id}/cancellation/effective-from-date`;

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      dealAction = 'Abandon deal';
      pageTitle = 'Check details before abandoning deal';
      reasonHeading = 'Reason for abandoning deal';
      warningText = 'When you abandon the deal it cannot be undone';
      previousPage = `/case/${_id}/cancellation/bank-request-date`;
    }

    const checkDetailsViewModel: CheckDetailsViewModel = {
      dealAction,
      pageTitle,
      reasonHeading,
      warningText,
      previousPage,
      isDealMIA: isDealMIA(deal.dealSnapshot.submissionType),
      activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
      user,
      ukefDealId: deal.dealSnapshot.details.ukefDealId,
      dealId: _id,
      cancellation,
    };

    return res.render('case/cancellation/check-details.njk', checkDetailsViewModel);
  } catch (error) {
    console.error('Error getting deal cancellation details', error);
    return res.render('_partials/problem-with-service.njk');
  }
};

/**
 * controller to post the deal cancellation
 *
 * @param req - The express request
 * @param res - The express response
 */
export const postDealCancellationDetails = async (req: PostDealCancellationDetailsRequest, res: Response) => {
  const { _id } = req.params;
  const { reason } = req.body;

  const bankRequestDate = Number(req.body.bankRequestDate);
  const effectiveFrom = req.body.effectiveFrom ? Number(req.body.effectiveFrom) : undefined;

  const { userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    await api.submitDealCancellation(_id, { reason, bankRequestDate, effectiveFrom }, userToken);

    const { ukefDealId } = deal.dealSnapshot.details;
    const now = new Date();
    const effectiveFromDateIsNowOrInPast = effectiveFrom && new Date(effectiveFrom) <= now;

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      req.flash(FLASH_TYPES.SUCCESS_MESSAGE, `Deal ${ukefDealId} abandoned`);
    } else if (effectiveFromDateIsNowOrInPast) {
      req.flash(FLASH_TYPES.SUCCESS_MESSAGE, `Deal ${ukefDealId} cancelled`);
    }

    return res.redirect(`/case/${_id}/deal`);
  } catch (error) {
    console.error('Error cancelling deal', error);
    return res.render('_partials/problem-with-service.njk');
  }
};
