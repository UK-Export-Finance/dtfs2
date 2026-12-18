import { Response } from 'express';
import { CustomExpressRequest, isDealMIA } from '@ukef/dtfs2-common';
import { format } from 'date-fns';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { asUserSession } from '@tfm-ui/helpers/express-session';
import { BankRequestDateViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { isDealCancellationInDraft } from '@tfm-ui/controllers/helpers/deal-cancellation-enabled.helper';
import { getPreviousPageUrlForCancellationFlow } from './helpers/get-previous-page-url';
import { validateBankRequestDate } from './validation/validate-bank-request-date';

export type GetBankRequestDateRequest = CustomExpressRequest<{ params: { _id: string }; query: { status?: string } }>;
export type PostBankRequestDateRequest = CustomExpressRequest<{
  params: { _id: string };
  query: { status?: string };
  reqBody: { 'bank-request-date-day': string; 'bank-request-date-month': string; 'bank-request-date-year': string };
}>;

const defaultPreviousPage = '/cancellation/reason';

/**
 * controller to get the bank request date page
 *
 * @param req - The express request
 * @param res - The express response
 */
export const getBankRequestDate = async (req: GetBankRequestDateRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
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

    const previouslyEnteredBankRequestDate = cancellation?.bankRequestDate && new Date(cancellation.bankRequestDate);

    const day = previouslyEnteredBankRequestDate ? format(previouslyEnteredBankRequestDate, 'd') : '';
    const month = previouslyEnteredBankRequestDate ? format(previouslyEnteredBankRequestDate, 'M') : '';
    const year = previouslyEnteredBankRequestDate ? format(previouslyEnteredBankRequestDate, 'yyyy') : '';

    let dealAction = 'Cancel deal';
    let pageTitle = 'Cancellation - Bank request date';

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      dealAction = 'Abandon deal';
      pageTitle = 'Abandonment - Bank request date';
    }

    const bankRequestDateViewModel: BankRequestDateViewModel = {
      dealAction,
      pageTitle,
      activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
      user,
      ukefDealId: deal.dealSnapshot.details.ukefDealId,
      dealId: _id,
      day,
      month,
      year,
      previousPage: getPreviousPageUrlForCancellationFlow(_id, defaultPreviousPage, status),
    };
    return res.render('case/cancellation/bank-request-date.njk', bankRequestDateViewModel);
  } catch (error) {
    console.error('Error getting bank request date', error);
    return res.render('_partials/problem-with-service.njk');
  }
};

/**
 * controller to update the bank request date
 *
 * @param req - The express request
 * @param res - The express response
 */
export const postBankRequestDate = async (req: PostBankRequestDateRequest, res: Response) => {
  const { _id } = req.params;
  const { status } = req.query;
  const { 'bank-request-date-day': day, 'bank-request-date-month': month, 'bank-request-date-year': year } = req.body;
  const { user, userToken } = asUserSession(req.session);

  try {
    const deal = await api.getDeal(_id, userToken);

    if (!deal || 'status' in deal) {
      return res.redirect('/not-found');
    }

    const { errors: validationErrors, bankRequestDate } = validateBankRequestDate({ day, month, year });

    if (validationErrors) {
      let dealAction = 'Cancel deal';
      let pageTitle = 'Cancellation - Bank request date';

      if (isDealMIA(deal.dealSnapshot.submissionType)) {
        dealAction = 'Abandon deal';
        pageTitle = 'Abandonment - Bank request date';
      }

      const bankRequestDateViewModel: BankRequestDateViewModel = {
        dealAction,
        pageTitle,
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
      return res.render('case/cancellation/bank-request-date.njk', bankRequestDateViewModel);
    }

    await api.updateDealCancellation(_id, { bankRequestDate: bankRequestDate?.valueOf() }, userToken);

    if (isDealMIA(deal.dealSnapshot.submissionType)) {
      return res.redirect(`/case/${_id}/cancellation/check-details`);
    }

    return res.redirect(`/case/${_id}/cancellation/effective-from-date`);
  } catch (error) {
    console.error('Error updating bank request date', error);
    return res.render('_partials/problem-with-service.njk');
  }
};
