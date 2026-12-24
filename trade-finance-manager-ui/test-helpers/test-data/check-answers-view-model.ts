import { PRIMARY_NAVIGATION_KEYS } from '../../server/constants';
import { aTfmSessionUser } from './tfm-session-user';
import { CheckDetailsViewModel } from '../../server/types/view-models';

export const aCheckDetailsViewModel = (): CheckDetailsViewModel => ({
  dealAction: 'Cancel deal',
  pageTitle: 'Check details before cancelling deal',
  reasonHeading: 'Reason for cancelling deal',
  warningText: 'When you cancel the deal it cannot be undone',
  previousPage: '/case/testId/cancellation/effective-from-date',
  isDealMIA: false,
  user: aTfmSessionUser(),
  activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
  ukefDealId: 'testUkefId',
  dealId: 'testId',
  cancellation: { reason: 'a reason', effectiveFrom: 1729007392441, bankRequestDate: 1729007392441 },
});
