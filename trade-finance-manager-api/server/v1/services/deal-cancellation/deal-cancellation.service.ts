import { endOfDay, format, isAfter, toDate } from 'date-fns';
import { HttpStatusCode } from 'axios';
import { AuditDetails, DATE_FORMATS, DealSubmissionType, isDealMIA, TEAMS, TfmDealCancellation } from '@ukef/dtfs2-common';
import sendTfmEmail from '../send-tfm-email';
import { ABANDON_DEAL, CANCEL_DEAL_PAST_DATE, CANCEL_DEAL_FUTURE_DATE } from '../../../constants/email-template-ids';
import * as api from '../../api';
import { formatFacilityIds } from './helpers/format-facility-ids';
import { UKEF_ID } from '../../../constants/deals';

const { D_MMMM_YYYY } = DATE_FORMATS;

type SubmitDealCancellationParams = {
  dealId: string;
  cancellation: TfmDealCancellation;
  auditDetails: AuditDetails;
};

export class DealCancellationService {
  /**
   * Sends email to PIM email address confirming the cancellation has been submitted
   * @param ukefDealId ukef deal id
   * @param dealCancellation deal cancellation object
   * @param facilityIds ukef facility ids
   * @param submissionType deal submission type
   *
   * This function is exported for unit testing only and should not be used outside of the service
   */
  public static async sendDealCancellationEmail(
    ukefDealId: string,
    dealCancellation: TfmDealCancellation,
    facilityIds: string[],
    submissionType: DealSubmissionType | null,
  ): Promise<void> {
    console.info(`Sending deal cancellation email for ${ukefDealId}`);

    const isMia = isDealMIA(submissionType);
    const endOfToday = endOfDay(new Date());

    const { email: pimEmail } = await api.findOneTeam(TEAMS.PIM.id);

    if (!pimEmail) {
      throw Error('Failed to send deal cancellation email to PIM');
    }

    const formattedBankRequestDate = format(dealCancellation.bankRequestDate, D_MMMM_YYYY);
    const cancelReason = dealCancellation.reason || '-';
    const sharedEmailVariables = {
      ukefDealId,
      bankRequestDate: formattedBankRequestDate,
      cancelReason,
      formattedFacilitiesList: formatFacilityIds(facilityIds),
    };

    if (isMia) {
      await sendTfmEmail(ABANDON_DEAL, pimEmail, sharedEmailVariables);
      return;
    }

    const effectiveFromDate = toDate(dealCancellation.effectiveFrom!);
    const emailTemplateId = isAfter(effectiveFromDate, endOfToday) ? CANCEL_DEAL_FUTURE_DATE : CANCEL_DEAL_PAST_DATE;
    const formattedEffectiveFromDate = format(effectiveFromDate, D_MMMM_YYYY);

    await sendTfmEmail(emailTemplateId, pimEmail, {
      ...sharedEmailVariables,
      effectiveFromDate: formattedEffectiveFromDate,
    });
  }

  /**
   * Submit the deal cancellation
   *
   * @param params
   * @param params.dealId the Deal ID
   * @param params.cancellation the deal cancellation object
   * @param params.auditDetails the users audit details
   */
  public static async submitDealCancellation({ dealId, cancellation, auditDetails }: SubmitDealCancellationParams) {
    console.info(`Submitting deal cancellation for ${dealId}`);

    const deal = await api.findOneDeal(dealId);

    if (!deal || ('status' in deal && deal.status === HttpStatusCode.BadRequest)) {
      throw new Error(`Failed to find deal ${dealId} when submitting deal cancellation`);
    }

    const submissionType = deal.dealSnapshot.submissionType;

    const { cancelledDealUkefId, riskExpiredFacilityUkefIds } = await api.submitDealCancellation({ dealId, cancellation, auditDetails });

    if (!riskExpiredFacilityUkefIds.length) {
      throw new Error(`Failed to find facility ids on deal ${dealId} when submitting deal cancellation. No email has been sent`);
    }

    if (riskExpiredFacilityUkefIds.includes(UKEF_ID.PENDING) || riskExpiredFacilityUkefIds.includes(UKEF_ID.TEST)) {
      throw new Error(`Some UKEF facility ids were invalid when submitting deal ${dealId} for cancellation. No email has been sent`);
    }

    await this.sendDealCancellationEmail(cancelledDealUkefId.toString(), cancellation, riskExpiredFacilityUkefIds, submissionType);
  }
}
