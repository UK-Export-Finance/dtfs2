import { describe, expect, it } from '@jest/globals';
import { DEAL_SUBMISSION_TYPE } from '@ukef/constants';
import { isDealMIA } from './is-deal-mia';

describe('isDealMIA', () => {
  it(`should return true when the submission type is ${DEAL_SUBMISSION_TYPE.MIA}`, () => {
    expect(isDealMIA(DEAL_SUBMISSION_TYPE.MIA)).toBe(true);
  });

  it.each([DEAL_SUBMISSION_TYPE.AIN, DEAL_SUBMISSION_TYPE.MIN, null])('should return false when the submission type is %s', (submissionType) => {
    expect(isDealMIA(submissionType)).toBe(false);
  });
});
