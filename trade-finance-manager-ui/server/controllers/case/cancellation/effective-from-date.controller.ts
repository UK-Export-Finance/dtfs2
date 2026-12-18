import { Response } from 'express';
import { CustomExpressRequest, isDealMIA } from '@ukef/dtfs2-common';
import { format } from 'date-fns';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { asUserSession } from '@tfm-ui/helpers/express-session';
import { EffectiveFromDateViewModel } from '@tfm-ui/types/view-models';
import { isDealCancellationInDraft } from '@tfm-ui/controllers/helpers/deal-cancellation-enabled.helper';
import api from '@tfm-ui/api';
import { validateEffectiveFromDate } from './validation/validate-effective-from-date';
import { getPreviousPageUrlForCancellationFlow } from './helpers/get-previous-page-url';

export type GetEffectiveFromDateRequest = CustomExpressRequest<{ params: { _id: string }; query: { status?: string } }>;
export type PostEffectiveFromDateRequest = CustomExpressRequest<{
  params: { _id: string };
  query: { status?: string };
  reqBody: { 'effective-from-date-day': string; 'effective-from-date-month': string; 'effective-from-date-year': string };
}>;

const defaultPreviousPage = '/cancellation/bank-request-date';

/**
 * controller to get the effective from date page
 *
 * @param req - The express request
 * @param res - The express response
 */
export const getEffectiveFromDate = async (req: GetEffectiveFromDateRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    // MIA deals are abandoned without an effective from date
    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      return res.redirect(`/case/${_id}/deal`);
    }

    const cancellation = await api.getDealCancellation(_id, userToken);

    if (!isDealCancellationInDraft(cancellation.status)) {
      return res.redirect(`/case/${_id}/deal`);
    }

    const previouslyEnteredEffectiveFromDate = cancellation?.effectiveFrom && new Date(cancellation.effectiveFrom);

    const day = previouslyEnteredEffectiveFromDate ? format(previouslyEnteredEffectiveFromDate, 'd') : '';
    const month = previouslyEnteredEffectiveFromDate ? format(previouslyEnteredEffectiveFromDate, 'M') : '';
    const year = previouslyEnteredEffectiveFromDate ? format(previouslyEnteredEffectiveFromDate, 'yyyy') : '';

    const effectiveFromDateViewModel: EffectiveFromDateViewModel = {
      activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
      user,
      ukefDealId: deal.dealSnapshot.details.ukefDealId,
      dealId: _id,
      day,
      month,
      year,
      previousPage: getPreviousPageUrlForCancellationFlow(_id, defaultPreviousPage, status),
    };
    return res.render('case/cancellation/effective-from-date.njk', effectiveFromDateViewModel);
  } catch (error) {
    console.error('Error getting bank request date', error);
    return res.render('_partials/problem-with-service.njk');
  }
};

/**
 * controller to update the effective from date
 *
 * @param req - The express request
 * @param res - The express response
 */
export const postEffectiveFromDate = async (req: PostEffectiveFromDateRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
  const { 'effective-from-date-day': day, 'effective-from-date-month': month, 'effective-from-date-year': year } = req.body;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      return res.redirect(`/case/${_id}/deal`);
    }

    const { errors: validationErrors, effectiveFromDate } = validateEffectiveFromDate({ day, month, year });

    if (validationErrors) {
      const effectiveFromDateViewModel: EffectiveFromDateViewModel = {
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user,
        ukefDealId: deal.dealSnapshot.details.ukefDealId,
        dealId: _id,
        day,
        month,
        year,
        errors: validationErrors,
        previousPage: getPreviousPageUrlForCancellationFlow(_id, defaultPreviousPage, status),
      };

      return res.render('case/cancellation/effective-from-date.njk', effectiveFromDateViewModel);
    }

    await api.updateDealCancellation(_id, { effectiveFrom: effectiveFromDate?.valueOf() }, userToken);

    return res.redirect(`/case/${_id}/cancellation/check-details`);
  } catch (error) {
    console.error('Error updating effective from date', error);
    return res.render('_partials/problem-with-service.njk');
  }
};
