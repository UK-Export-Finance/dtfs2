import { createMocks } from 'node-mocks-http';
import { DEAL_SUBMISSION_TYPE, TFM_DEAL_CANCELLATION_STATUS } from '@ukef/dtfs2-common';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { CancelCancellationViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { getCancelCancellation, GetCancelCancellationRequest } from './cancel-cancellation.controller';
import { aRequestSession } from '../../../../test-helpers';

jest.mock('../../../api', () => ({
  getDeal: jest.fn(),
  getDealCancellation: jest.fn(),
}));

const dealId = 'dealId';
const ukefDealId = 'ukefDealId';

describe('getCancelCancellation', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('redirects to not found if the deal does not exist', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue(undefined);

    const { req, res } = createMocks<GetCancelCancellationRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getCancelCancellation(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  it('redirects to not found if the dealId is invalid', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue({ status: 400, data: 'Invalid deal id' });

    const { req, res } = createMocks<GetCancelCancellationRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getCancelCancellation(req, res);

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

      const { req, res } = createMocks<GetCancelCancellationRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getCancelCancellation(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('redirects to deal summary page if the deal cancellation is not in draft', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ status: TFM_DEAL_CANCELLATION_STATUS.COMPLETED });

      const { req, res } = createMocks<GetCancelCancellationRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getCancelCancellation(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('renders the cancel cancellation page', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ reason: 'reason', status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const previousPage = 'previousPage';
      const session = aRequestSession();

      const { req, res } = createMocks<GetCancelCancellationRequest>({
        params: { _id: dealId },
        session,
        headers: {
          referer: previousPage,
        },
      });

      // Act
      await getCancelCancellation(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/cancel.njk');
      expect(res._getRenderData() as CancelCancellationViewModel).toEqual({
        dealAction: 'Cancel deal',
        pageTitle: 'Cancellation - Reason for cancelling',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        previousPage,
      });
    });
  });

  describe(`when the deal type is ${DEAL_SUBMISSION_TYPE.MIA}`, () => {
    it('renders the cancel abandonment page', async () => {
      // Arrange
      jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: DEAL_SUBMISSION_TYPE.MIA } });
      jest.mocked(api.getDealCancellation).mockResolvedValue({ reason: 'reason', status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const previousPage = 'previousPage';
      const session = aRequestSession();

      const { req, res } = createMocks<GetCancelCancellationRequest>({
        params: { _id: dealId },
        session,
        headers: {
          referer: previousPage,
        },
      });

      // Act
      await getCancelCancellation(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/cancel.njk');
      expect(res._getRenderData() as CancelCancellationViewModel).toEqual({
        dealAction: 'Abandon deal',
        pageTitle: 'Abandonment - Reason for abandoning',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        previousPage,
      });
    });
  });
});
