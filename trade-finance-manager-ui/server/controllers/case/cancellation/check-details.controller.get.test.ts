import { createMocks } from 'node-mocks-http';
import { DEAL_SUBMISSION_TYPE, TFM_DEAL_CANCELLATION_STATUS } from '@ukef/dtfs2-common';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { CheckDetailsViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { aRequestSession } from '../../../../test-helpers';
import { getDealCancellationDetails, GetDealCancellationDetailsRequest } from './check-details.controller';

jest.mock('../../../api', () => ({
  getDeal: jest.fn(),
  getDealCancellation: jest.fn(),
}));

const dealId = 'dealId';
const ukefDealId = 'ukefDealId';

describe('getDealCancellationDetails', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('redirects to not found if the deal does not exist', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue(undefined);

    const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getDealCancellationDetails(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  it('redirects to not found if the dealId is invalid', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue({ status: 400, data: 'Invalid deal id' });

    const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getDealCancellationDetails(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  describe.each([DEAL_SUBMISSION_TYPE.AIN, DEAL_SUBMISSION_TYPE.MIN])('when the deal type is %s', (validDealType) => {
    beforeEach(() => {
      jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: validDealType } });
    });

    it('redirects to deal summary page if the deal cancellation is empty', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({});

      const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getDealCancellationDetails(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('redirects to deal summary page if the deal cancellation is not in draft', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ status: TFM_DEAL_CANCELLATION_STATUS.COMPLETED });

      const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getDealCancellationDetails(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('should render the check details page with deal cancellation details', async () => {
      const reason = 'test reaspn';
      const bankRequestDate = new Date('2024-01-01').valueOf();
      const effectiveFrom = new Date('2024-03-03').valueOf();

      const session = aRequestSession();

      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ reason, effectiveFrom, bankRequestDate, status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
        params: { _id: dealId },
        session,
      });

      // Act
      await getDealCancellationDetails(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/check-details.njk');
      expect(res._getRenderData() as CheckDetailsViewModel).toEqual({
        dealAction: 'Cancel deal',
        pageTitle: 'Check details before cancelling deal',
        reasonHeading: 'Reason for cancelling deal',
        warningText: 'When you cancel the deal it cannot be undone',
        previousPage: `/case/${dealId}/cancellation/effective-from-date`,
        isDealMIA: false,
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        cancellation: { reason, bankRequestDate, effectiveFrom, status: TFM_DEAL_CANCELLATION_STATUS.DRAFT },
      });
    });
  });

  describe(`when the deal type is ${DEAL_SUBMISSION_TYPE.MIA}`, () => {
    it('should render the check details page with deal abandonment details', async () => {
      // Arrange
      const reason = 'test reason';
      const bankRequestDate = new Date('2024-01-01').valueOf();
      const session = aRequestSession();

      jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: DEAL_SUBMISSION_TYPE.MIA } });
      jest.mocked(api.getDealCancellation).mockResolvedValue({ reason, bankRequestDate, status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const { req, res } = createMocks<GetDealCancellationDetailsRequest>({
        params: { _id: dealId },
        session,
      });

      // Act
      await getDealCancellationDetails(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/check-details.njk');
      expect(res._getRenderData() as CheckDetailsViewModel).toEqual({
        dealAction: 'Abandon deal',
        pageTitle: 'Check details before abandoning deal',
        reasonHeading: 'Reason for abandoning deal',
        warningText: 'When you abandon the deal it cannot be undone',
        previousPage: `/case/${dealId}/cancellation/bank-request-date`,
        isDealMIA: true,
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        cancellation: { reason, bankRequestDate, status: TFM_DEAL_CANCELLATION_STATUS.DRAFT },
      });
    });
  });
});
