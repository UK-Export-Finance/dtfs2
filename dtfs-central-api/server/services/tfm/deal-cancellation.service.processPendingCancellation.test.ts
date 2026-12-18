import {
  AuditDetails,
  DEAL_STATUS,
  DEAL_SUBMISSION_TYPE,
  DEAL_TYPE,
  FACILITY_STAGE,
  TfmActivity,
  TfmDeal,
  TfmDealCancellation,
  TfmFacility,
  TfmUser,
  UKEF,
} from '@ukef/dtfs2-common';
import { generateTfmAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { aTfmUser } from '@ukef/dtfs2-common/mock-data-backend';
import { ObjectId } from 'mongodb';
import { DealCancellationService } from './deal-cancellation.service';
import { aTfmFacility } from '../../../test-helpers';
import { PortalFacilityRepo } from '../../repositories/portal/facilities.repo';
import { PortalDealService } from '../portal/deal.service';

const dealType = DEAL_TYPE.GEF;
const submissionType = DEAL_SUBMISSION_TYPE.AIN;

const riskExpiredFacilityIds = [new ObjectId(), new ObjectId()];

const mockRepositoryResponse = {
  cancelledDeal: { dealSnapshot: { dealType, submissionType } } as TfmDeal,
  riskExpiredFacilities: riskExpiredFacilityIds.map((_id) => ({ ...aTfmFacility(), _id })),
};

const submitDealCancellationMock = jest.fn(() => Promise.resolve(mockRepositoryResponse)) as jest.Mock<
  Promise<{
    cancelledDeal: TfmDeal;
    riskExpiredFacilities: TfmFacility[];
  }>
>;

const findOneUserByIdMock = jest.fn() as jest.Mock<Promise<TfmUser | null>>;

const updatePortalDealStatusMock = jest.fn() as jest.Mock<Promise<void>>;
const updatePortalFacilitiesMock = jest.fn() as jest.Mock<Promise<void>>;
const addGefDealCancelledActivityMock = jest.fn() as jest.Mock<Promise<void>>;

jest.mock('../../repositories/tfm-deals-repo/tfm-deal-cancellation.repo', () => ({
  TfmDealCancellationRepo: {
    submitDealCancellation: (params: { dealId: string; cancellation: TfmDealCancellation; activity: TfmActivity; auditDetails: AuditDetails }) =>
      submitDealCancellationMock(params),
  },
}));

jest.mock('../../repositories/tfm-users-repo', () => ({
  TfmUsersRepo: {
    findOneUserById: (id: string | ObjectId) => findOneUserByIdMock(id),
  },
}));

const mockUser = aTfmUser();

const dealId = new ObjectId();

describe('DealCancellationService', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  describe('processPendingCancellation', () => {
    const cancellation: TfmDealCancellation & { effectiveFrom: number } = {
      reason: 'a reason',
      bankRequestDate: 0,
      effectiveFrom: 0,
    };

    beforeEach(() => {
      jest.clearAllMocks();

      findOneUserByIdMock.mockResolvedValue(mockUser);

      jest.spyOn(PortalDealService, 'updateStatus').mockImplementation(updatePortalDealStatusMock);
      jest.spyOn(PortalFacilityRepo, 'updateManyByDealId').mockImplementation(updatePortalFacilitiesMock);
      jest.spyOn(PortalDealService, 'addGefDealCancelledActivity').mockImplementation(addGefDealCancelledActivityMock);

      cancellation.bankRequestDate = new Date().valueOf();
      cancellation.effectiveFrom = new Date().valueOf();
    });

    const auditDetails = generateTfmAuditDetails(aTfmUser()._id);

    it('should call submitDealCancellation with the correct params', async () => {
      // Act
      await DealCancellationService.processPendingCancellation(dealId, cancellation, auditDetails, submissionType);

      // Assert
      expect(submitDealCancellationMock).toHaveBeenCalledTimes(1);
      expect(submitDealCancellationMock).toHaveBeenCalledWith({ dealId, cancellation, submissionType, auditDetails });
    });

    it(`should call PortalDealService.updateStatus with ${DEAL_STATUS.CANCELLED} status`, async () => {
      // Act
      await DealCancellationService.processPendingCancellation(dealId, cancellation, auditDetails, submissionType);

      // Assert
      expect(updatePortalDealStatusMock).toHaveBeenCalledTimes(1);
      expect(updatePortalDealStatusMock).toHaveBeenCalledWith({ dealId, dealType, auditDetails, newStatus: DEAL_STATUS.CANCELLED });
    });

    it(`should call PortalFacilityRepo.updateManyByDealId with facilityStage ${DEAL_STATUS.CANCELLED} status for each facility`, async () => {
      // Act
      await DealCancellationService.processPendingCancellation(dealId, cancellation, auditDetails, submissionType);

      // Assert
      expect(updatePortalFacilitiesMock).toHaveBeenCalledTimes(1);
      expect(updatePortalFacilitiesMock).toHaveBeenCalledWith(dealId, { facilityStage: FACILITY_STAGE.RISK_EXPIRED }, auditDetails);
    });

    it('should call PortalDealService.addGefDealCancellationPendingActivity with the correct params', async () => {
      // Arrange
      const expectedAuthor = {
        firstName: UKEF.ACRONYM,
      };
      const effectiveFrom = new Date(cancellation.effectiveFrom);

      // Act
      await DealCancellationService.processPendingCancellation(dealId, cancellation, auditDetails, submissionType);

      // Assert
      expect(addGefDealCancelledActivityMock).toHaveBeenCalledTimes(1);
      expect(addGefDealCancelledActivityMock).toHaveBeenCalledWith({
        dealId,
        dealType,
        submissionType,
        author: expectedAuthor,
        auditDetails,
        effectiveFrom,
      });
    });

    it('should return the deal cancellation response object', async () => {
      // Act
      const dealCancellationResponse = await DealCancellationService.processPendingCancellation(dealId, cancellation, auditDetails, submissionType);

      // Assert
      const expected = DealCancellationService.getTfmDealCancellationResponse(mockRepositoryResponse);

      expect(dealCancellationResponse).toEqual(expected);
    });
  });
});
