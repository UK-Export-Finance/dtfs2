import httpMocks from 'node-mocks-http';
import { HttpStatusCode } from 'axios';
import * as dtfsCommon from '@ukef/dtfs2-common';
import {
  PORTAL_LOGIN_STATUS,
  DEAL_SUBMISSION_TYPE,
  DEAL_STATUS,
  PortalFacilityAmendmentWithUkefId,
  PORTAL_AMENDMENT_STATUS,
  CURRENCY,
} from '@ukef/dtfs2-common';
import { aPortalSessionUser } from '@ukef/dtfs2-common/test-helpers';
import { postFacilityValue, PostFacilityValueRequest } from './post-facility-value';
import { MOCK_BASIC_DEAL } from '../../../utils/mocks/mock-applications';
import { MOCK_ISSUED_FACILITY } from '../../../utils/mocks/mock-facilities';
import { FacilityValueViewModel } from '../../../types/view-models/amendments/facility-value-view-model';
import { getCurrencySymbol } from '../../../utils/get-currency-symbol';
import { validationErrorHandler } from '../../../utils/helpers';
import { validateFacilityValue } from './validation';
import { getAmendmentsUrl, getNextPage } from '../helpers/navigation.helper';
import { PORTAL_AMENDMENT_PAGES } from '../../../constants/amendments';
import { PortalFacilityAmendmentWithUkefIdMockBuilder } from '../../../../test-helpers/mock-amendment';
import { ValidationError } from '../../../types/validation-error';

const getFacilityMock = jest.fn();
const getApplicationMock = jest.fn();
const getAmendmentMock = jest.fn();
const updateAmendmentMock = jest.fn();
const getLatestAmendmentFacilityValueAndCoverEndDateMock = jest.fn();

jest.mock('../../../services/api', () => ({
  getApplication: (...args: unknown[]) => getApplicationMock(...args),
  getFacility: (...args: unknown[]) => getFacilityMock(...args),
  getAmendment: (...args: unknown[]) => getAmendmentMock(...args),
  updateAmendment: (...args: unknown[]) => updateAmendmentMock(...args),
  getLatestAmendmentFacilityValueAndCoverEndDate: (...args: unknown[]) => getLatestAmendmentFacilityValueAndCoverEndDateMock(...args),
}));

console.error = jest.fn();

const dealId = 'dealId';
const facilityId = 'facilityId';
const amendmentId = 'amendmentId';

const aMockError = () => new Error();

const previousPage = 'previousPage';

const mockUser = aPortalSessionUser();
const userToken = 'userToken';

const currentValueAndCoverEndDate = {
  coverEndDate: 1735689600,
  value: 1000000,
};

const getHttpMocks = (facilityValue: string = '10000') =>
  httpMocks.createMocks<PostFacilityValueRequest>({
    params: {
      dealId,
      facilityId,
      amendmentId,
    },
    session: {
      user: mockUser,
      userToken,
      loginStatus: PORTAL_LOGIN_STATUS.VALID_2FA,
    },
    body: {
      previousPage,
      facilityValue,
    },
  });

const mockDeal = { ...MOCK_BASIC_DEAL, submissionType: DEAL_SUBMISSION_TYPE.AIN, status: DEAL_STATUS.UKEF_ACKNOWLEDGED, submissionCount: 1 };

const currencyUpdate = MOCK_ISSUED_FACILITY.details?.currency?.id;

describe('postFacilityValue', () => {
  let amendment: PortalFacilityAmendmentWithUkefId;
  let canMakerCancelAmendment: boolean;

  beforeEach(() => {
    jest.resetAllMocks();
    jest.restoreAllMocks();

    jest.spyOn(dtfsCommon, 'isPortalFacilityAmendmentsFeatureFlagEnabled').mockReturnValue(true);
    jest.spyOn(console, 'error');

    amendment = new PortalFacilityAmendmentWithUkefIdMockBuilder()
      .withStatus(PORTAL_AMENDMENT_STATUS.DRAFT)
      .withDealId(dealId)
      .withFacilityId(facilityId)
      .withAmendmentId(amendmentId)
      .withChangeFacilityValue(true)
      .build();

    getApplicationMock.mockResolvedValue(mockDeal);
    getFacilityMock.mockResolvedValue(MOCK_ISSUED_FACILITY);
    getAmendmentMock.mockResolvedValue(amendment);
    updateAmendmentMock.mockResolvedValue(amendment);
    getLatestAmendmentFacilityValueAndCoverEndDateMock.mockResolvedValue(currentValueAndCoverEndDate);

    canMakerCancelAmendment = amendment.status === PORTAL_AMENDMENT_STATUS.DRAFT;
  });

  it('should call getApplication with the correct dealId and userToken', async () => {
    // Arrange
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(getApplicationMock).toHaveBeenCalledTimes(1);
    expect(getApplicationMock).toHaveBeenCalledWith({ dealId, userToken: req.session.userToken });
  });

  it('should call getFacility with the correct facilityId and userToken', async () => {
    // Arrange
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(getFacilityMock).toHaveBeenCalledTimes(1);
    expect(getFacilityMock).toHaveBeenCalledWith({ facilityId, userToken: req.session.userToken });
  });

  it('should call getAmendment with the correct amendmentId and userToken', async () => {
    // Arrange
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(getAmendmentMock).toHaveBeenCalledTimes(1);
    expect(getAmendmentMock).toHaveBeenCalledWith({ facilityId, amendmentId, userToken: req.session.userToken });
  });

  it('should not call updateAmendment if the facilityValue is invalid', async () => {
    // Arrange
    const { req, res } = getHttpMocks('not a number');

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(updateAmendmentMock).toHaveBeenCalledTimes(0);
  });

  it('should render the page with validation errors if facilityValue is empty', async () => {
    // Arrange
    const facilityValue = '';
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const expectedRenderData: FacilityValueViewModel = {
      exporterName: mockDeal.exporter.companyName,
      facilityType: MOCK_ISSUED_FACILITY.details.type,
      cancelUrl: getAmendmentsUrl({ dealId, facilityId, amendmentId, page: PORTAL_AMENDMENT_PAGES.CANCEL }),
      previousPage,
      currencySymbol: getCurrencySymbol(MOCK_ISSUED_FACILITY.details.currency!.id),
      errors: validationErrorHandler({ errRef: 'facilityValue', errMsg: 'Enter a new facility value' }),
      facilityValue,
      canMakerCancelAmendment,
    };

    expect(res._getStatusCode()).toEqual(HttpStatusCode.Ok);
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData()).toEqual(expectedRenderData);
  });

  it.each(['1000.000', '123.', '1e3', '.999'])('should reject a malformed facility value: %s', async (facilityValue) => {
    // Arrange
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData().errors).toEqual(validationErrorHandler({ errRef: 'facilityValue', errMsg: 'Enter a new facility value' }));
    expect(updateAmendmentMock).not.toHaveBeenCalled();
  });

  it.each(['.99', '.1'])('should report a value below 1 when the leading zero is omitted: %s', async (facilityValue) => {
    // Arrange
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Asser
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData().errors).toEqual(validationErrorHandler({ errRef: 'facilityValue', errMsg: 'Enter a valid facility value' }));
    expect(updateAmendmentMock).not.toHaveBeenCalled();
  });

  it('should render the page with validation errors if facilityValue is invalid', async () => {
    // Arrange
    const facilityValue = 'not a number';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const expectedRenderData: FacilityValueViewModel = {
      exporterName: mockDeal.exporter.companyName,
      facilityType: MOCK_ISSUED_FACILITY.details.type,
      cancelUrl: getAmendmentsUrl({ dealId, facilityId, amendmentId, page: PORTAL_AMENDMENT_PAGES.CANCEL }),
      previousPage,
      currencySymbol: getCurrencySymbol(MOCK_ISSUED_FACILITY.details.currency!.id),
      errors: validationErrorHandler((validateFacilityValue(facilityValueNumerical) as { errors: ValidationError[] }).errors),
      facilityValue,
      canMakerCancelAmendment,
    };

    expect(res._getStatusCode()).toEqual(HttpStatusCode.Ok);
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData()).toEqual(expectedRenderData);
  });

  it('should render the page with validation errors if facilityValue is below 1', async () => {
    // Arrange
    const facilityValue = '0.99';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const expectedRenderData: FacilityValueViewModel = {
      exporterName: mockDeal.exporter.companyName,
      facilityType: MOCK_ISSUED_FACILITY.details.type,
      cancelUrl: getAmendmentsUrl({ dealId, facilityId, amendmentId, page: PORTAL_AMENDMENT_PAGES.CANCEL }),
      previousPage,
      currencySymbol: getCurrencySymbol(MOCK_ISSUED_FACILITY.details.currency!.id),
      errors: validationErrorHandler((validateFacilityValue(facilityValueNumerical) as { errors: ValidationError[] }).errors),
      facilityValue,
      canMakerCancelAmendment,
    };

    expect(res._getStatusCode()).toEqual(HttpStatusCode.Ok);
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData()).toEqual(expectedRenderData);
  });

  it('should render the page with validation errors if facilityValue is above 1 trillion', async () => {
    // Arrange
    const facilityValue = '1,000,000,000,000.01';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const expectedRenderData: FacilityValueViewModel = {
      exporterName: mockDeal.exporter.companyName,
      facilityType: MOCK_ISSUED_FACILITY.details.type,
      cancelUrl: getAmendmentsUrl({ dealId, facilityId, amendmentId, page: PORTAL_AMENDMENT_PAGES.CANCEL }),
      previousPage,
      currencySymbol: getCurrencySymbol(MOCK_ISSUED_FACILITY.details.currency!.id),
      errors: validationErrorHandler((validateFacilityValue(facilityValueNumerical) as { errors: ValidationError[] }).errors),
      facilityValue,
      canMakerCancelAmendment,
    };

    expect(res._getStatusCode()).toEqual(HttpStatusCode.Ok);
    expect(res._getRenderView()).toEqual('partials/amendments/facility-value.njk');
    expect(res._getRenderData()).toEqual(expectedRenderData);
  });

  it('should call updateAmendment if the facilityValue is valid', async () => {
    // Arrange
    const facilityValue = '1,000';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const tfmUpdate = {
      ...amendment.tfm,
      value: {
        value: Number(facilityValueNumerical),
        currency: currencyUpdate,
      },
    };

    expect(updateAmendmentMock).toHaveBeenCalledTimes(1);
    expect(updateAmendmentMock).toHaveBeenCalledWith({
      facilityId,
      amendmentId,
      update: { value: Number(facilityValueNumerical), currentValue: currentValueAndCoverEndDate.value, currency: currencyUpdate, tfm: tfmUpdate },
      userToken,
    });
    expect(console.error).toHaveBeenCalledTimes(0);
  });

  it(`should call updateAmendment with ${CURRENCY.GBP} when currency is not provided`, async () => {
    // Arrange
    const facilityValue = '1,000';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    const facilityNoCurrency = MOCK_ISSUED_FACILITY;
    delete facilityNoCurrency.details.currency;

    getFacilityMock.mockResolvedValue(facilityNoCurrency);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const tfmUpdate = {
      ...amendment.tfm,
      value: {
        value: Number(facilityValueNumerical),
        currency: CURRENCY.GBP,
      },
    };

    expect(updateAmendmentMock).toHaveBeenCalledTimes(1);
    expect(updateAmendmentMock).toHaveBeenCalledWith({
      facilityId,
      amendmentId,
      update: { value: Number(facilityValueNumerical), currentValue: currentValueAndCoverEndDate.value, currency: CURRENCY.GBP, tfm: tfmUpdate },
      userToken,
    });
    expect(console.error).toHaveBeenCalledTimes(0);
  });

  it(`should call updateAmendment with ${CURRENCY.USD} when currency provided is ${CURRENCY.USD}`, async () => {
    // Arrange
    const facilityValue = '1,000';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    const facilityUSD = MOCK_ISSUED_FACILITY;
    facilityUSD.details.currency = { id: CURRENCY.USD };

    getFacilityMock.mockResolvedValue(facilityUSD);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const tfmUpdate = {
      ...amendment.tfm,
      value: {
        value: Number(facilityValueNumerical),
        currency: CURRENCY.USD,
      },
    };

    expect(updateAmendmentMock).toHaveBeenCalledTimes(1);
    expect(updateAmendmentMock).toHaveBeenCalledWith({
      facilityId,
      amendmentId,
      update: { value: Number(facilityValueNumerical), currentValue: currentValueAndCoverEndDate.value, currency: CURRENCY.USD, tfm: tfmUpdate },
      userToken,
    });
    expect(console.error).toHaveBeenCalledTimes(0);
  });

  it(`should call updateAmendment with ${CURRENCY.GBP} when currency provided is an empty string`, async () => {
    // Arrange
    const facilityValue = '1,000';
    const facilityValueNumerical = dtfsCommon.getMonetaryValueAsNumber(facilityValue);
    const { req, res } = getHttpMocks(facilityValue);

    const facilityCurrencyEmptyString = MOCK_ISSUED_FACILITY;
    // @ts-ignore - testing empty currency
    facilityCurrencyEmptyString.details.currency = { id: '' };

    getFacilityMock.mockResolvedValue(facilityCurrencyEmptyString);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const tfmUpdate = {
      ...amendment.tfm,
      value: {
        value: Number(facilityValueNumerical),
        currency: CURRENCY.GBP,
      },
    };

    expect(updateAmendmentMock).toHaveBeenCalledTimes(1);
    expect(updateAmendmentMock).toHaveBeenCalledWith({
      facilityId,
      amendmentId,
      update: { value: Number(facilityValueNumerical), currentValue: currentValueAndCoverEndDate.value, currency: CURRENCY.GBP, tfm: tfmUpdate },
      userToken,
    });
    expect(console.error).toHaveBeenCalledTimes(0);
  });

  it('should call updateAmendment if the facilityValue is valid, when javascript is disabled', async () => {
    // Arrange
    const facilityValue = '1000';
    const { req, res } = getHttpMocks(facilityValue);

    getFacilityMock.mockResolvedValue(MOCK_ISSUED_FACILITY);

    // Act
    await postFacilityValue(req, res);

    // Assert
    const tfmUpdate = {
      ...amendment.tfm,
      value: {
        value: Number(facilityValue),
        currency: currencyUpdate,
      },
    };

    expect(updateAmendmentMock).toHaveBeenCalledTimes(1);
    expect(updateAmendmentMock).toHaveBeenCalledWith({
      facilityId,
      amendmentId,
      update: { value: Number(facilityValue), currentValue: currentValueAndCoverEndDate.value, currency: currencyUpdate, tfm: tfmUpdate },
      userToken,
    });
    expect(console.error).toHaveBeenCalledTimes(0);
  });

  it('should redirect to the next page if facilityValue is valid', async () => {
    // Arrange
    const facilityValue = '10000';
    const { req, res } = getHttpMocks(facilityValue);

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getStatusCode()).toEqual(HttpStatusCode.Found);
    expect(res._getRedirectUrl()).toEqual(getNextPage(PORTAL_AMENDMENT_PAGES.FACILITY_VALUE, amendment));
  });

  it(`should redirect to the next page if facilityValue is valid and the change query parameter is true`, async () => {
    // Arrange
    const facilityValue = '10000';
    const { req, res } = getHttpMocks(facilityValue);
    req.query = { change: 'true' };

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getStatusCode()).toEqual(HttpStatusCode.Found);
    expect(res._getRedirectUrl()).toEqual(getNextPage(PORTAL_AMENDMENT_PAGES.FACILITY_VALUE, amendment, req.query.change === 'true'));
  });

  it('should redirect if the facility is not found', async () => {
    // Arrange
    const { req, res } = getHttpMocks();
    getFacilityMock.mockResolvedValue({ details: undefined });

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getStatusCode()).toEqual(HttpStatusCode.Found);
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Deal %s or Facility %s was not found', dealId, facilityId);
  });

  it('should redirect to "/not-found" if the amendment is not found', async () => {
    // Arrange
    const { req, res } = getHttpMocks();
    getAmendmentMock.mockResolvedValue(undefined);

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getStatusCode()).toEqual(HttpStatusCode.Found);
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Amendment %s was not found for the facility %s', amendmentId, facilityId);
  });

  it('should redirect if the deal is not found', async () => {
    // Arrange
    const { req, res } = getHttpMocks();
    getApplicationMock.mockResolvedValue(undefined);

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getStatusCode()).toEqual(HttpStatusCode.Found);
    expect(res._getRedirectUrl()).toEqual(`/not-found`);
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Deal %s or Facility %s was not found', dealId, facilityId);
  });

  it('should render problem with service if getApplication throws an error', async () => {
    // Arrange
    const mockError = aMockError();
    getApplicationMock.mockRejectedValue(mockError);
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getRenderView()).toEqual('partials/problem-with-service.njk');
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Error posting amendments facility value page %o', mockError);
  });

  it('should render problem with service if getFacility throws an error', async () => {
    // Arrange
    const mockError = aMockError();
    getFacilityMock.mockRejectedValue(mockError);
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getRenderView()).toEqual('partials/problem-with-service.njk');
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Error posting amendments facility value page %o', mockError);
  });

  it('should render problem with service if updateAmendment throws an error', async () => {
    // Arrange
    const mockError = aMockError();
    updateAmendmentMock.mockRejectedValue(mockError);
    const { req, res } = getHttpMocks();

    // Act
    await postFacilityValue(req, res);

    // Assert
    expect(res._getRenderView()).toEqual('partials/problem-with-service.njk');
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('Error posting amendments facility value page %o', mockError);
  });
});
