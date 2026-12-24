import { AnyObject, DATE_FORMATS, DEAL_SUBMISSION_TYPE, TfmDealCancellation, TfmDealCancellationResponse } from '@ukef/dtfs2-common';
import { generateTfmAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { add, format } from 'date-fns';
import { ABANDON_DEAL, CANCEL_DEAL_FUTURE_DATE, CANCEL_DEAL_PAST_DATE } from '../../../constants/email-template-ids';
import sendTfmEmail from '../send-tfm-email';
import { DealCancellationService } from './deal-cancellation.service';
import { formatFacilityIds } from './helpers/format-facility-ids';
import { MOCK_TFM_SESSION_USER } from '../../__mocks__/mock-tfm-session-user';

const mockPimEmailAddress = 'pim@example.com';
const ukefDealId = 'ukefDealId';
const ukefFacilityIds = ['aFacilityId'];

const submitDealCancellationMock = jest.fn() as jest.Mock<Promise<TfmDealCancellationResponse>>;
const findOneDealMock = jest.fn((): { dealSnapshot: { submissionType: string } } | false | { status: number } => ({
  dealSnapshot: { submissionType: 'Automatic Inclusion Notice' },
}));

jest.mock('../send-tfm-email');
jest.mock('../../api', () => ({
  findOneTeam: jest.fn(() => ({ email: mockPimEmailAddress })),
  findOneDeal: () => findOneDealMock(),
  submitDealCancellation: jest.fn((params: AnyObject) => submitDealCancellationMock(params)),
}));

const dealId = 'dealId';

const today = new Date();
const tomorrow = add(new Date(), { days: 1 });

describe('deal cancellation service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('submitDealCancellation', () => {
    beforeEach(() => {
      submitDealCancellationMock.mockResolvedValue({
        cancelledDealUkefId: ukefDealId,
        riskExpiredFacilityUkefIds: ukefFacilityIds,
      } as TfmDealCancellationResponse);
    });

    it.each([false as const, { status: 400 }])('should throw before submitting if the deal lookup returns %p', async (lookupResult) => {
      // Arrange
      findOneDealMock.mockReturnValueOnce(lookupResult);
      const cancellation = { reason: 'a reason', bankRequestDate: today.valueOf(), effectiveFrom: today.valueOf() };
      const auditDetails = generateTfmAuditDetails(MOCK_TFM_SESSION_USER._id);

      // Act / Assert
      await expect(DealCancellationService.submitDealCancellation({ dealId, cancellation, auditDetails })).rejects.toThrow(
        `Failed to find deal ${dealId} when submitting deal cancellation`,
      );
      expect(submitDealCancellationMock).not.toHaveBeenCalled();
      expect(sendTfmEmail).not.toHaveBeenCalled();
    });

    describe('when effective date is in the future', () => {
      const aDealCancellation = (): TfmDealCancellation => ({
        reason: 'a reason',
        bankRequestDate: today.valueOf(),
        effectiveFrom: tomorrow.valueOf(),
      });

      it('calls submitDealCancellation', async () => {
        // Arrange
        const cancellation = aDealCancellation();
        const auditDetails = generateTfmAuditDetails(MOCK_TFM_SESSION_USER._id);

        // Act
        await DealCancellationService.submitDealCancellation({ dealId, cancellation, auditDetails });

        // Assert
        expect(submitDealCancellationMock).toHaveBeenCalledTimes(1);
        expect(submitDealCancellationMock).toHaveBeenCalledWith({ dealId, cancellation, auditDetails });
      });

      it('calls sendTfmEmail with the correct parameters', async () => {
        // Arrange
        const cancellation = aDealCancellation();
        const auditDetails = generateTfmAuditDetails(MOCK_TFM_SESSION_USER._id);

        // Act
        await DealCancellationService.submitDealCancellation({ dealId, cancellation, auditDetails });

        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(CANCEL_DEAL_FUTURE_DATE, mockPimEmailAddress, {
          cancelReason: cancellation.reason,
          bankRequestDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          effectiveFromDate: format(tomorrow, DATE_FORMATS.D_MMMM_YYYY),
          formattedFacilitiesList: formatFacilityIds(ukefFacilityIds),
          ukefDealId,
        });
      });
    });

    describe('when effective date is today', () => {
      const aDealCancellation = (): TfmDealCancellation => ({ reason: 'a reason', bankRequestDate: today.valueOf(), effectiveFrom: today.valueOf() });

      it('calls sendTfmEmail with the correct parameters', async () => {
        // Arrange
        const cancellation = aDealCancellation();
        const auditDetails = generateTfmAuditDetails(MOCK_TFM_SESSION_USER._id);

        // Act
        await DealCancellationService.submitDealCancellation({ dealId, cancellation, auditDetails });
        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(CANCEL_DEAL_PAST_DATE, mockPimEmailAddress, {
          cancelReason: cancellation.reason,
          bankRequestDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          effectiveFromDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          formattedFacilitiesList: formatFacilityIds(ukefFacilityIds),
          ukefDealId,
        });
      });
    });
  });

  describe('sendDealCancellationEmail', () => {
    it('should throw when a non-MIA deal has no effective date', async () => {
      // Arrange
      const dealCancellation = { reason: 'a reason', bankRequestDate: today.valueOf() };

      // Act / Assert
      await expect(
        DealCancellationService.sendDealCancellationEmail(ukefDealId, dealCancellation, ukefFacilityIds, DEAL_SUBMISSION_TYPE.AIN),
      ).rejects.toThrow();
    });

    describe('when effective date is in the future', () => {
      const aDealCancellation = (): TfmDealCancellation => ({
        reason: 'a reason',
        bankRequestDate: today.valueOf(),
        effectiveFrom: tomorrow.valueOf(),
      });

      it('calls sendTfmEmail with the correct parameters', async () => {
        // Arrange
        const dealCancellation = aDealCancellation();

        // Act
        await DealCancellationService.sendDealCancellationEmail(ukefDealId, aDealCancellation(), ukefFacilityIds, DEAL_SUBMISSION_TYPE.AIN);

        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(CANCEL_DEAL_FUTURE_DATE, mockPimEmailAddress, {
          cancelReason: dealCancellation.reason,
          bankRequestDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          effectiveFromDate: format(tomorrow, DATE_FORMATS.D_MMMM_YYYY),
          formattedFacilitiesList: formatFacilityIds(ukefFacilityIds),
          ukefDealId,
        });
      });
    });

    describe('when effective date is today', () => {
      const aDealCancellation = (): TfmDealCancellation => ({ reason: 'a reason', bankRequestDate: today.valueOf(), effectiveFrom: today.valueOf() });

      it('calls sendTfmEmail with the correct parameters', async () => {
        // Arrange
        const dealCancellation = aDealCancellation();

        // Act
        await DealCancellationService.sendDealCancellationEmail(ukefDealId, aDealCancellation(), ukefFacilityIds, DEAL_SUBMISSION_TYPE.AIN);

        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(CANCEL_DEAL_PAST_DATE, mockPimEmailAddress, {
          cancelReason: dealCancellation.reason,
          bankRequestDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          effectiveFromDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          formattedFacilitiesList: formatFacilityIds(ukefFacilityIds),
          ukefDealId,
        });
      });

      it('sends the reason as `-` when it is an empty string', async () => {
        // Arrange
        const dealCancellation = { ...aDealCancellation(), reason: '' };

        // Act
        await DealCancellationService.sendDealCancellationEmail(ukefDealId, dealCancellation, ukefFacilityIds, DEAL_SUBMISSION_TYPE.AIN);

        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(
          CANCEL_DEAL_PAST_DATE,
          mockPimEmailAddress,
          expect.objectContaining({
            cancelReason: '-',
          }),
        );
      });
    });

    describe(`when the deal is ${DEAL_SUBMISSION_TYPE.MIA}`, () => {
      const aDealAbandonment = (): TfmDealCancellation => ({ reason: 'a reason', bankRequestDate: today.valueOf() });

      it('should call sendTfmEmail with the abandonment template and no effective from date', async () => {
        // Arrange
        const dealAbandonment = aDealAbandonment();

        // Act
        await DealCancellationService.sendDealCancellationEmail(ukefDealId, dealAbandonment, ukefFacilityIds, DEAL_SUBMISSION_TYPE.MIA);

        // Assert
        expect(sendTfmEmail).toHaveBeenCalledTimes(1);
        expect(sendTfmEmail).toHaveBeenCalledWith(ABANDON_DEAL, mockPimEmailAddress, {
          cancelReason: dealAbandonment.reason,
          bankRequestDate: format(today, DATE_FORMATS.D_MMMM_YYYY),
          formattedFacilitiesList: formatFacilityIds(ukefFacilityIds),
          ukefDealId,
        });
      });
    });
  });
});
