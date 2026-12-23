import { createMocks } from 'node-mocks-http';
import { DEAL_SUBMISSION_TYPE, TFM_DEAL_CANCELLATION_STATUS } from '@ukef/dtfs2-common';
import { format } from 'date-fns';
import { PRIMARY_NAVIGATION_KEYS } from '@tfm-ui/constants';
import { BankRequestDateViewModel } from '@tfm-ui/types/view-models';
import api from '@tfm-ui/api';
import { getBankRequestDate, GetBankRequestDateRequest } from './bank-request-date.controller';
import { aRequestSession } from '../../../../test-helpers';

jest.mock('../../../api', () => ({
  getDeal: jest.fn(),
  getDealCancellation: jest.fn(),
}));

const dealId = 'dealId';
const ukefDealId = 'ukefDealId';
const previousPage = `/case/${dealId}/cancellation/reason`;

describe('getBankRequestDate', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('redirects to not found if the deal does not exist', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue(undefined);

    const { req, res } = createMocks<GetBankRequestDateRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getBankRequestDate(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  it('redirects to not found if the dealId is invalid', async () => {
    // Arrange
    jest.mocked(api.getDeal).mockResolvedValue({ status: 400, data: 'Invalid deal id' });

    const { req, res } = createMocks<GetBankRequestDateRequest>({
      params: { _id: dealId },
      session: aRequestSession(),
    });

    // Act
    await getBankRequestDate(req, res);

    // Assert
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
  });

  describe.each([DEAL_SUBMISSION_TYPE.AIN, DEAL_SUBMISSION_TYPE.MIN])('when the deal type is %s', (validDealType) => {
    beforeEach(() => {
      jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: validDealType } });
    });

    it('redirects to deal summary page if the deal cancellation is empty', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({});

      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('redirects to deal summary page if the deal cancellation is not in draft', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ status: TFM_DEAL_CANCELLATION_STATUS.COMPLETED });

      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRedirectUrl()).toEqual(`/case/${dealId}/deal`);
    });

    it('renders the bank request date page without prepopulated data when it does not exist', async () => {
      // Arrange
      jest.mocked(api.getDealCancellation).mockResolvedValue({ reason: '', status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const session = aRequestSession();

      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/bank-request-date.njk');
      expect(res._getRenderData() as BankRequestDateViewModel).toEqual({
        dealAction: 'Cancel deal',
        pageTitle: 'Cancellation - Bank request date',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        day: '',
        month: '',
        year: '',
        previousPage,
      });
    });

    it('renders the bank request date page with prepopulated data when it exists', async () => {
      // Arrange
      const existingBankRequestDate = new Date('2024-03-21');
      jest
        .mocked(api.getDealCancellation)
        .mockResolvedValue({ reason: '', bankRequestDate: existingBankRequestDate.valueOf(), status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const session = aRequestSession();

      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        session: aRequestSession(),
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/bank-request-date.njk');
      expect(res._getRenderData() as BankRequestDateViewModel).toEqual({
        dealAction: 'Cancel deal',
        pageTitle: 'Cancellation - Bank request date',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        day: format(existingBankRequestDate, 'd'),
        month: format(existingBankRequestDate, 'M'),
        year: format(existingBankRequestDate, 'yyyy'),
        previousPage,
      });
    });

    it('renders the page with the back URL as the check details page when "change" is passed in as a query parameter', async () => {
      // Arrange
      const existingBankRequestDate = new Date('2024-03-21');
      jest
        .mocked(api.getDealCancellation)
        .mockResolvedValue({ bankRequestDate: existingBankRequestDate.valueOf(), status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const session = aRequestSession();

      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        query: { status: 'change' },
        session,
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/bank-request-date.njk');
      expect(res._getRenderData() as BankRequestDateViewModel).toEqual({
        dealAction: 'Cancel deal',
        pageTitle: 'Cancellation - Bank request date',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        day: format(existingBankRequestDate, 'd'),
        month: format(existingBankRequestDate, 'M'),
        year: format(existingBankRequestDate, 'yyyy'),
        previousPage: `/case/${dealId}/cancellation/check-details`,
      });
    });
  });

  describe(`when the deal type is ${DEAL_SUBMISSION_TYPE.MIA}`, () => {
    it('should render the abandonment bank request date page', async () => {
      // Arrange
      jest.mocked(api.getDeal).mockResolvedValue({ dealSnapshot: { details: { ukefDealId }, submissionType: DEAL_SUBMISSION_TYPE.MIA } });
      jest.mocked(api.getDealCancellation).mockResolvedValue({ status: TFM_DEAL_CANCELLATION_STATUS.DRAFT });

      const session = aRequestSession();
      const { req, res } = createMocks<GetBankRequestDateRequest>({
        params: { _id: dealId },
        session,
      });

      // Act
      await getBankRequestDate(req, res);

      // Assert
      expect(res._getRenderView()).toEqual('case/cancellation/bank-request-date.njk');
      expect(res._getRenderData() as BankRequestDateViewModel).toEqual({
        dealAction: 'Abandon deal',
        pageTitle: 'Abandonment - Bank request date',
        activePrimaryNavigation: PRIMARY_NAVIGATION_KEYS.ALL_DEALS,
        user: session.user,
        ukefDealId,
        dealId,
        day: '',
        month: '',
        year: '',
        previousPage,
      });
    });
  });
});
