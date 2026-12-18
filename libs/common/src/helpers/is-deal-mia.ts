import { DEAL_SUBMISSION_TYPE } from '@ukef/constants';
import { DealSubmissionType } from '@ukef/types';

/**
 * Checks whether a deal has a manual inclusion application submission type.
 */
export const isDealMIA = (submissionType: DealSubmissionType | null): boolean => submissionType === DEAL_SUBMISSION_TYPE.MIA;
