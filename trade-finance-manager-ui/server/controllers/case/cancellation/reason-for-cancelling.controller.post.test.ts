import { createMocks } from 'node-mocks-http';
import { DEAL_SUBMISSION_TYPE } from '@ukef/dtfs2-common';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { ReasonForCancellingErrorsViewModel, ReasonForCancellingViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { postReasonForCancelling, PostReasonForCancellingRequest } from './reason-for-cancelling.controller';
import { aRequestSession } from '../../../../test-helpers';

const validateReasonForCancellingMock: jest.Mock<ReasonForCancellingErrorsViewModel> = jest.fn(() => ({
  errorSummary: [],
  reasonForCancellingErrorMessage: undefined,
}));

jest.mock('./validation/validate-reason-for-cancelling', () => ({
  validateReasonForCancelling: (reason: string | undefined) => validateReasonForCancellingMock(reason),
}));

jest.mock('../../../api', () => ({
  getDeal: jest.fn(),
  updateDealCancellation: jest.fn(),
}));

const dealId = 'dealId';
const ukefDealId = 'ukefDealId';
const dealTypes = [
  {
    submissionType: DEAL_SUBMISSION_TYPE.AIN,
    dealAction: 'Cancel deal',
    pageTitle: 'Cancellation - Reason for cancelling',
    reasonHeading: 'Reason for cancelling deal (optional)',
  },
  {
    submissionType: DEAL_SUBMISSION_TYPE.MIN,
    dealAction: 'Cancel deal',
    pageTitle: 'Cancellation - Reason for cancelling',
    reasonHeading: 'Reason for cancelling deal (optional)',
  },
  {
    submissionType: DEAL_SUBMISSION_TYPE.MIA,
    dealAction: 'Abandon deal',
    pageTitle: 'Abandonment - Reason for abandoning',
    reasonHeading: 'Reason for abandoning deal (optional)',
  },
];

describe('postReasonForCancelling', () => {
  beforeEach(() => {
    jest.resetAllMocks();

    jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: DEAL_SUBMISSION_TYPE.AIN } });
  });

  it('redirects to not found if the deal does not exist', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue(undefined);

    const { req, res } = createMocks<PostReasonForCancellingRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
      body: {
        reason: 'reasonForCancelling',
      },
    });

    // Act
    await postReasonForCancelling(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  it('redirects to not found if the dealId is invalid', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue({ status: 400, data: 'Invalid deal id' });

    const { req, res } = createMocks<PostReasonForCancellingRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
      body: {
        reason: 'reasonForCancelling',
      },
    });

    // Act
    await postReasonForCancelling(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  describe.each(dealTypes)('when the deal type is $submissionType', ({ submissionType, dealAction, pageTitle, reasonHeading }) => {
    describe('when there are validation errors', () => {
      const validationErrors = {
        errorSummary: [{ text: 'an error', href: 'reason ' }],
        reasonForCancellingErrorMessage: 'reasonForCancellingErrorMessage',
      };

      beforeEach(() => {
        validateReasonForCancellingMock.mockReturnValueOnce(validationErrors);
        jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType } });
      });

      it('calls validateReasonForCancelling', async () => {
        // Arrange
        const reasonForCancelling = 'reasonForCancelling';
        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          session: aRequestSession(),
          body: {
            reason: reasonForCancelling,
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        expect(validateReasonForCancellingMock).toHaveBeenCalledTimes(1);
        expect(validateReasonForCancellingMock).toHaveBeenCalledWith(reasonForCancelling);
      });

      it('renders the reason for cancelling page with errors', async () => {
        // Arrange
        const reasonForCancelling = 'reasonForCancelling';
        const session = aRequestSession();

        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          session,
          body: {
            reason: reasonForCancelling,
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        // Assert
        expect(res._getRenderView()).toEqual('case/cancellation/reason-for-cancelling.njk');
        expect(res._getRenderData() as ReasonForCancellingViewModel).toEqual({
          dealAction,
          pageTitle,
          reasonHeading,
          activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
          user: session.user,
          ukefDealId,
          dealId,
          errors: validationErrors,
          reasonForCancelling,
          previousPage: `/case/${dealId}/deal`,
        });
      });

      it('renders the page with the back URL as the check details page when "change" is passed in as a query parameter', async () => {
        // Arrange
        const reasonForCancelling = 'reasonForCancelling';

        const session = aRequestSession();

        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          query: { status: 'change' },
          session,
          body: {
            reason: reasonForCancelling,
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        // Assert
        expect(res._getRenderView()).toEqual('case/cancellation/reason-for-cancelling.njk');
        expect(res._getRenderData() as ReasonForCancellingViewModel).toEqual({
          dealAction,
          pageTitle,
          reasonHeading,
          activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
          user: session.user,
          ukefDealId,
          dealId,
          errors: validationErrors,
          reasonForCancelling,
          previousPage: `/case/${dealId}/cancellation/check-details`,
        });
      });

      it('does not update the deal cancellation object', async () => {
        // Arrange
        const reasonForCancelling = 'reasonForCancelling';
        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          session: aRequestSession(),
          body: {
            reason: reasonForCancelling,
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        // Assert
        expect(api.updateDealCancellation).toHaveBeenCalledTimes(0);
      });
    });
    describe('when there are no validation errors', () => {
      beforeEach(() => {
        validateReasonForCancellingMock.mockReturnValueOnce({
          errorSummary: [],
          reasonForCancellingErrorMessage: undefined,
        });
        jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType } });
      });

      it('updates the deal cancellation reason', async () => {
        // Arrange
        const reason = 'reason';

        const session = aRequestSession();

        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          session,
          body: {
            reason,
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        // Assert
        expect(api.updateDealCancellation).toHaveBeenCalledTimes(1);
        expect(api.updateDealCancellation).toHaveBeenCalledWith(dealId, { reason }, session.userToken);
      });

      it('redirects to the bank request date page', async () => {
        // Arrange
        const { req, res } = createMocks<PostReasonForCancellingRequest>({
          params: { _id: dealId },
          session: aRequestSession(),
          body: {
            reason: 'reasonForCancelling',
          },
        });

        // Act
        await postReasonForCancelling(req, res);

        // Assert
        expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/cancellation/bank-request-date`);
      });
    });
  });
});
