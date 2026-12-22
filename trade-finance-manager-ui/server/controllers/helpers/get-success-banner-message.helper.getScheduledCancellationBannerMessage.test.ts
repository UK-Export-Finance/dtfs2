import { format } from 'date-fns';
import {
  DEAL_SUBMISSION_TYPE,
  TFM_DEAL_CANCELLATION_STATUS,
  TfmDealCancellationWithStatus,
  DATE_FORMATS,
  DEAL_TYPE,
  MappedDealSnapshot,
} from '@ukef/dtfs2-common';
import { getScheduledCancellationBannerMessage } from './get-success-banner-message.helper';

const getDealCancellationMock = jest.fn() as jest.Mock<Promise<Partial<TfmDealCancellationWithStatus>>>;

jest.mock('../../api', () => ({
  getDealCancellation: (id: string, token: string) => getDealCancellationMock(id, token),
}));

const { AIN, MIN, MIA } = DEAL_SUBMISSION_TYPE;

const userToken = 'userToken';
const dealId = 'dealId';
const ukefDealId = 'ukefDealId';

describe('getScheduledCancellationBannerMessage', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe.each([AIN, MIN])('when the deal is %s', (submissionType) => {
    const dealSnapshot = {
      dealType: DEAL_TYPE.GEF,
      submissionType,
      _id: dealId,
      details: { ukefDealId },
    } as unknown as MappedDealSnapshot;

    it('should return null if deal cancellation is in draft', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({
        bankRequestDate: new Date().valueOf(),
        effectiveFrom: new Date().valueOf(),
        reason: '',
        status: TFM_DEAL_CANCELLATION_STATUS.DRAFT,
      });

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
      expect(getDealCancellationMock).toHaveBeenCalledWith(dealId, userToken);
    });

    it('should return null if deal cancellation is completed', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({
        bankRequestDate: new Date().valueOf(),
        effectiveFrom: new Date().valueOf(),
        reason: '',
        status: TFM_DEAL_CANCELLATION_STATUS.COMPLETED,
      });

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
    });

    it('should return null if there is no deal cancellation', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({});

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
    });

    it('should return correct message if deal is pending cancellation', async () => {
      // Arrange
      const effectiveFromDate = new Date();
      getDealCancellationMock.mockResolvedValueOnce({
        bankRequestDate: new Date().valueOf(),
        effectiveFrom: effectiveFromDate.valueOf(),
        reason: '',
        status: TFM_DEAL_CANCELLATION_STATUS.PENDING,
      });

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      const expectedFormattedDate = format(effectiveFromDate, DATE_FORMATS.D_MMMM_YYYY);
      const expected = `Deal ${ukefDealId} scheduled for cancellation on ${expectedFormattedDate}`;

      expect(response).toEqual(expected);
    });
  });

  describe(`when the deal is ${MIA}`, () => {
    const dealSnapshot = {
      dealType: DEAL_TYPE.GEF,
      submissionType: MIA,
      _id: dealId,
      details: { ukefDealId },
    } as unknown as MappedDealSnapshot;

    it('should return null if deal cancellation is in draft', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({
        bankRequestDate: new Date().valueOf(),
        effectiveFrom: new Date().valueOf(),
        reason: '',
        status: TFM_DEAL_CANCELLATION_STATUS.DRAFT,
      });

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
      expect(getDealCancellationMock).toHaveBeenCalledWith(dealId, userToken);
    });

    it('should return null if deal cancellation is completed', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({
        bankRequestDate: new Date().valueOf(),
        effectiveFrom: new Date().valueOf(),
        reason: '',
        status: TFM_DEAL_CANCELLATION_STATUS.COMPLETED,
      });

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
    });

    it('should return null if there is no deal cancellation', async () => {
      // Arrange
      getDealCancellationMock.mockResolvedValueOnce({});

      // Act
      const response = await getScheduledCancellationBannerMessage({ userToken, dealSnapshot });

      // Assert
      expect(response).toBeNull();
    });
  });
});
