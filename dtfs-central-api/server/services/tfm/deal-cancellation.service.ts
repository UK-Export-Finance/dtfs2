import {
  ACTIVITY_TYPES,
  AuditDetails,
  DEAL_STATUS,
  DealSubmissionType,
  FACILITY_STAGE,
  getUkefDealId,
  InvalidAuditDetailsError,
  isDealMIA,
  TfmActivity,
  TfmAuditDetails,
  TfmDeal,
  TfmDealCancellation,
  TfmDealCancellationResponse,
  TfmFacility,
  UKEF,
} from '@ukef/dtfs2-common';
import { ObjectId } from 'mongodb';
import { endOfDay, getUnixTime, isAfter, toDate } from 'date-fns';
import { TfmDealCancellationRepo } from '../../repositories/tfm-deals-repo';
import { TfmUsersRepo } from '../../repositories/tfm-users-repo';
import { PortalDealService } from '../portal/deal.service';
import { PortalFacilityRepo } from '../../repositories/portal/facilities.repo';

export class DealCancellationService {
  /**
   * Submit a deal cancellation, either cancelling the deal or scheduling it for the
   * future depending on the effective date
   *
   * @param dealId The deal id to be cancelled
   * @param cancellation - the cancellation
   * @param auditDetails - the users audit details
   * @returns Tfm deal cancellation response
   */
  public static async submitDealCancellation(
    dealId: ObjectId | string,
    cancellation: TfmDealCancellation,
    auditDetails: TfmAuditDetails,
  ): Promise<TfmDealCancellationResponse> {
    console.info('Submitting deal cancellation for deal ID %s', dealId);

    const effectiveFrom = cancellation.effectiveFrom ? toDate(cancellation.effectiveFrom) : undefined;
    const endOfToday = endOfDay(new Date());

    const cancellationIsInFuture = effectiveFrom && isAfter(effectiveFrom, endOfToday);

    const user = await TfmUsersRepo.findOneUserById(auditDetails.id);

    if (!user) {
      throw new InvalidAuditDetailsError(`Supplied auditDetails 'id' ${auditDetails.id.toString()} does not correspond to a valid user`);
    }

    const author = {
      firstName: user.firstName,
      lastName: user.lastName,
      _id: user._id.toString(),
    };

    const deal = await TfmDealCancellationRepo.findDealById(dealId);

    const activity: TfmActivity = {
      type: isDealMIA(deal.dealSnapshot.submissionType) ? ACTIVITY_TYPES.ABANDONMENT : ACTIVITY_TYPES.CANCELLATION,
      timestamp: getUnixTime(new Date()),
      author,
      ...cancellation,
    };

    // If the deal cancellation effective date is in future
    if (cancellationIsInFuture) {
      const { cancelledDeal, riskExpiredFacilities } = await TfmDealCancellationRepo.scheduleDealCancellation({
        dealId,
        cancellation,
        activity,
        auditDetails,
      });

      const {
        dealSnapshot: { dealType },
      } = cancelledDeal;

      await PortalDealService.updateStatus({
        dealId,
        newStatus: DEAL_STATUS.PENDING_CANCELLATION,
        auditDetails,
        dealType,
      });

      await PortalDealService.addGefDealCancellationPendingActivity({
        dealId,
        dealType,
        author,
        auditDetails,
        effectiveFrom,
      });

      return this.getTfmDealCancellationResponse({ cancelledDeal, riskExpiredFacilities });
    }

    // If the deal cancellation effective date is either in past or present
    const { cancelledDeal, riskExpiredFacilities } = await TfmDealCancellationRepo.submitDealCancellation({
      dealId,
      cancellation,
      submissionType: deal.dealSnapshot.submissionType,
      activity,
      auditDetails,
    });

    const {
      dealSnapshot: { dealType, submissionType },
    } = cancelledDeal;

    await PortalDealService.updateStatus({
      dealId,
      newStatus: isDealMIA(submissionType) ? DEAL_STATUS.ABANDONED : DEAL_STATUS.CANCELLED,
      auditDetails,
      dealType,
    });

    let facilityStage;

    if (isDealMIA(submissionType)) {
      facilityStage = FACILITY_STAGE.ABANDONED;
    } else {
      facilityStage = FACILITY_STAGE.RISK_EXPIRED;
    }

    await PortalFacilityRepo.updateManyByDealId(dealId, { facilityStage }, auditDetails);

    await PortalDealService.addGefDealCancelledActivity({
      dealId,
      dealType,
      submissionType,
      author,
      auditDetails,
      effectiveFrom,
    });

    return this.getTfmDealCancellationResponse({ cancelledDeal, riskExpiredFacilities });
  }

  /**
   * Process a pending deal cancellation
   * This is executed in a CRON job.
   * @param dealId The deal id to be cancelled
   * @param cancellation - the cancellation
   * @param auditDetails - the users audit details
   * @param dealSubmissionType - the deal submission type
   * @returns Tfm deal cancellation response
   */
  public static async processPendingCancellation(
    dealId: ObjectId | string,
    cancellation: TfmDealCancellation,
    auditDetails: AuditDetails,
    dealSubmissionType: DealSubmissionType | null,
  ): Promise<TfmDealCancellationResponse> {
    console.info('Processing pending deal cancellation for deal ID %s', dealId);

    const { cancelledDeal, riskExpiredFacilities } = await TfmDealCancellationRepo.submitDealCancellation({
      dealId,
      cancellation,
      submissionType: dealSubmissionType,
      auditDetails,
    });

    const {
      dealSnapshot: { dealType, submissionType },
    } = cancelledDeal;

    const effectiveFrom = cancellation.effectiveFrom ? toDate(cancellation.effectiveFrom) : undefined;

    await PortalDealService.updateStatus({
      dealId,
      newStatus: DEAL_STATUS.CANCELLED,
      auditDetails,
      dealType,
    });

    await PortalFacilityRepo.updateManyByDealId(dealId, { facilityStage: FACILITY_STAGE.RISK_EXPIRED }, auditDetails);

    /**
     * NOTE: Because this is executed during a CRON job,
     * there is no user data.
     * Therefore, we set the author with a simple UKEF name.
     */
    const author = {
      firstName: UKEF.ACRONYM,
    };

    await PortalDealService.addGefDealCancelledActivity({
      dealId,
      dealType,
      submissionType,
      author,
      auditDetails,
      effectiveFrom,
    });

    return this.getTfmDealCancellationResponse({ cancelledDeal, riskExpiredFacilities });
  }

  /**
   * Maps values returned by repository to return deal cancellation DTO
   *
   * @param repositoryResponse - The response from the deal cancellation repository method
   * @returns Tfm deal cancellation response DTO
   */
  public static getTfmDealCancellationResponse({ cancelledDeal, riskExpiredFacilities }: { cancelledDeal: TfmDeal; riskExpiredFacilities: TfmFacility[] }) {
    const cancelledDealUkefId = getUkefDealId(cancelledDeal.dealSnapshot) as string;

    return {
      cancelledDealUkefId,
      riskExpiredFacilityUkefIds: riskExpiredFacilities.map(({ facilitySnapshot }) => facilitySnapshot.ukefFacilityId as string),
    };
  }
}
