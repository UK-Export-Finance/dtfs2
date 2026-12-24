import { DEAL_SUBMISSION_TYPE } from '@ukef/constants';
import { DealSubmissionType } from '@ukef/types';

/**
 * Checks whether a deal has a manual inclusion application submission type.
 * @param submissionType The submission type of the deal.
 * @returns True if the deal has a manual inclusion application submission type, false otherwise.
 */
export const isDealMIA = (submissionType: DealSubmissionType | null): boolean => submissionType === DEAL_SUBMISSION_TYPE.MIA;
