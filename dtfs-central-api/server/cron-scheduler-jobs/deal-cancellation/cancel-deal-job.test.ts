import { add, sub } from 'date-fns';
import { ObjectId } from 'mongodb';
import {
  AuditDetails,
  DEAL_SUBMISSION_TYPE,
  DealSubmissionType,
  now,
  TFM_DEAL_CANCELLATION_STATUS,
  TfmDeal,
  TfmDealCancellation,
  TfmDealCancellationResponse,
} from '@ukef/dtfs2-common';
import { generateSystemAuditDetails } from '@ukef/dtfs2-common/change-stream';
import { cancelDealJob } from './cancel-deal-job';

const today = now();

const processPendingCancellationMock = jest.fn() as jest.Mock<Promise<TfmDealCancellationResponse>>;
const findPendingDealCancellationsMock = jest.fn() as jest.Mock<Promise<TfmDeal[]>>;

jest.mock('../../repositories/tfm-deals-repo', () => ({
  TfmDealCancellationRepo: {
    findPendingDealCancellations: () => findPendingDealCancellationsMock(),
  },
}));

jest.mock('../../services/tfm/deal-cancellation.service', () => ({
  DealCancellationService: {
    processPendingCancellation: (dealId: string, cancellation: TfmDealCancellation, auditDetails: AuditDetails, submissionType: DealSubmissionType) =>
      processPendingCancellationMock(dealId, cancellation, auditDetails, submissionType),
  },
}));

const aDealWithPendingCancellation = ({
  effectiveFrom,
  submissionType = DEAL_SUBMISSION_TYPE.AIN,
}: {
  effectiveFrom: number;
  submissionType?: DealSubmissionType;
}) =>
  ({
    _id: new ObjectId(),
    dealSnapshot: { submissionType },
    tfm: {
      cancellation: {
        status: TFM_DEAL_CANCELLATION_STATUS.PENDING,
        effectiveFrom,
        reason: '',
        bankRequestDate: sub(today, { days: 1 }).valueOf(),
      },
    },
  }) as TfmDeal;

describe('cancelDealJob', () => {
  const dealWithCancellationInFuture = aDealWithPendingCancellation({ effectiveFrom: add(today, { days: 1 }).valueOf() });
  const dealWithCancellationToday = aDealWithPendingCancellation({ effectiveFrom: today.valueOf() });
  const dealWithCancellationInPast = aDealWithPendingCancellation({
    effectiveFrom: sub(today, { days: 1 }).valueOf(),
    submissionType: DEAL_SUBMISSION_TYPE.MIN,
  });

  beforeEach(() => {
    jest.resetAllMocks();
    findPendingDealCancellationsMock.mockResolvedValueOnce([dealWithCancellationInFuture, dealWithCancellationToday, dealWithCancellationInPast]);
  });

  it('should be scheduled to run', () => {
    expect(cancelDealJob.cronExpression).toEqual(process.env.DEAL_CANCELLATION_SCHEDULE);
  });

  it('should have the correct description', () => {
    expect(cancelDealJob.description).toEqual('Cancel deals in the database that are pending cancellation & the effective from date has passed');
  });

  it('should call findPendingDealCancellations', async () => {
    // Act
    await cancelDealJob.task('manual');

    // Assert
    expect(findPendingDealCancellationsMock).toHaveBeenCalledTimes(1);
  });

  it('should call processPendingCancellation with the correct arguments', async () => {
    // Act
    await cancelDealJob.task('manual');

    // Assert
    expect(processPendingCancellationMock).toHaveBeenCalledTimes(2);
    expect(processPendingCancellationMock).toHaveBeenCalledWith(
      dealWithCancellationToday._id,
      dealWithCancellationToday.tfm.cancellation,
      generateSystemAuditDetails(),
      DEAL_SUBMISSION_TYPE.AIN,
    );
    expect(processPendingCancellationMock).toHaveBeenCalledWith(
      dealWithCancellationInPast._id,
      dealWithCancellationInPast.tfm.cancellation,
      generateSystemAuditDetails(),
      DEAL_SUBMISSION_TYPE.MIN,
    );
  });
});
