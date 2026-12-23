import { DEAL_SUBMISSION_TYPE, TEAM_IDS, TFM_DEAL_CANCELLATION_STATUS, TfmSessionUser } from '@ukef/dtfs2-common';
import { canDealBeCancelled, canSubmissionTypeBeCancelled, isUserAllowedToCancelDeal, isDealCancellationInDraft } from './deal-cancellation.helper';

const pimUser = { teams: [TEAM_IDS.PIM] } as TfmSessionUser;
const nonPimUser = { teams: [TEAM_IDS.UNDERWRITERS] } as TfmSessionUser;

const { AIN, MIN, MIA } = DEAL_SUBMISSION_TYPE;
const { COMPLETED, PENDING, DRAFT } = TFM_DEAL_CANCELLATION_STATUS;

describe('isUserAllowedToCancelDeal', () => {
  it('should return true when user is a PIM user', () => {
    const result = isUserAllowedToCancelDeal(pimUser);

    expect(result).toEqual(true);
  });

  it('should return false when user is not a PIM user', () => {
    const result = isUserAllowedToCancelDeal(nonPimUser);

    expect(result).toEqual(false);
  });
});

describe('canSubmissionTypeBeCancelled', () => {
  it.each([AIN, MIN])('should return true when deal submission type is %s', (submissionType) => {
    const result = canSubmissionTypeBeCancelled(submissionType);

    expect(result).toEqual(true);
  });

  it(`should return true when deal submission type is ${MIA}`, () => {
    const result = canSubmissionTypeBeCancelled(MIA);

    expect(result).toEqual(true);
  });
});

describe('canDealStillBeCancelled', () => {
  it(`should return false when the cancellation status is ${COMPLETED}`, () => {
    const result = canDealBeCancelled(COMPLETED);

    expect(result).toEqual(false);
  });

  it(`should return false when the cancellation status is ${PENDING}`, () => {
    const result = canDealBeCancelled(PENDING);

    expect(result).toEqual(false);
  });

  it(`should return true when the cancellation status is ${DRAFT}`, () => {
    const result = canDealBeCancelled(DRAFT);

    expect(result).toEqual(true);
  });

  it(`should return true when the cancellation status is undefined`, () => {
    const result = canDealBeCancelled();

    expect(result).toEqual(true);
  });
});

describe('isDealCancellationInDraft', () => {
  it(`should return false when the cancellation status is ${COMPLETED}`, () => {
    const result = isDealCancellationInDraft(COMPLETED);

    expect(result).toEqual(false);
  });

  it(`should return false when the cancellation status is ${PENDING}`, () => {
    const result = isDealCancellationInDraft(PENDING);

    expect(result).toEqual(false);
  });

  it(`should return true when the cancellation status is ${DRAFT}`, () => {
    const result = isDealCancellationInDraft(DRAFT);

    expect(result).toEqual(true);
  });

  it(`should return false when the cancellation status is undefined`, () => {
    const result = isDealCancellationInDraft();

    expect(result).toEqual(false);
  });
});
