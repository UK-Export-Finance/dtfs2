import axios, { HttpStatusCode } from 'axios';
import * as dotenv from 'dotenv';
import { HEADERS } from '@ukef/dtfs2-common';
import { Response } from 'express';
import httpMocks, { MockRequest, MockResponse, RequestOptions } from 'node-mocks-http';
import { getByCompaniesHouseIndustryCode, UkefIndustryCodeRequest } from './ukef-industry-code.controller';

dotenv.config({ quiet: true });

const { APIM_MDM_VALUE, APIM_MDM_KEY, APIM_MDM_URL } = process.env;
const headers = {
  [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
  [String(APIM_MDM_KEY)]: APIM_MDM_VALUE,
};

const mockCompaniesHouseIndustryCode = '1406';

const mockMdmResponse = {
  ukefIndustryCode: '1003',
};

let req: MockRequest<UkefIndustryCodeRequest>;
let res: MockResponse<Response>;

const createHttpMocks = (options?: RequestOptions) => httpMocks.createMocks<UkefIndustryCodeRequest>(options);

jest.mock('axios');

beforeEach(() => {
  jest.spyOn(axios, 'isAxiosError').mockImplementation((value) => jest.requireActual<typeof import('axios')>('axios').isAxiosError(value));
});

describe('getByCompaniesHouseIndustryCode', () => {
  beforeEach(() => {
    ({ req, res } = createHttpMocks({
      params: { industryCode: mockCompaniesHouseIndustryCode },
    }));

    console.info = jest.fn();
    console.error = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it(`should return ${HttpStatusCode.InternalServerError} when an error is thrown`, async () => {
    // Arrange
    const mockError = Object.assign(new Error('Mock error'), { code: 'ECONNRESET', isAxiosError: true });

    jest.mocked(axios).mockRejectedValueOnce(mockError);

    // Act
    await getByCompaniesHouseIndustryCode(req, res);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(2);

    expect(console.error).toHaveBeenNthCalledWith(1, 'Error calling UKEF Industry Code API, %o', expect.objectContaining({ code: 'ECONNRESET' }));

    expect(console.error).toHaveBeenNthCalledWith(
      2,
      '🚩 Error occurred during UKEF industry code endpoint call %o',
      expect.objectContaining({ message: 'void response received' }),
    );

    expect(res._getStatusCode()).toBe(HttpStatusCode.InternalServerError);
    expect(res._getData()).toEqual({ status: HttpStatusCode.InternalServerError, message: 'Error occurred during UKEF industry code endpoint call' });
  });

  it(`should forward non-${HttpStatusCode.Ok} status and body when APIM MDM returns an HTTP error response`, async () => {
    // Arrange
    const mockAxiosError = {
      isAxiosError: true,
      response: {
        status: HttpStatusCode.BadGateway,
        data: {
          status: HttpStatusCode.BadGateway,
          message: 'MDM upstream error',
          errors: [{ code: 'UPSTREAM_FAILURE' }],
        },
      },
    };

    jest.mocked(axios).mockRejectedValueOnce(mockAxiosError);

    // Act
    await getByCompaniesHouseIndustryCode(req, res);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      'Error calling UKEF Industry Code API, %o',
      expect.objectContaining({
        responseStatus: mockAxiosError.response.status,
        data: { ...mockAxiosError.response.data, errors: [{ code: 'UPSTREAM_FAILURE' }] },
      }),
    );

    expect(res._getStatusCode()).toBe(mockAxiosError.response.status);
    expect(res._getData()).toEqual(mockAxiosError.response.data);
  });

  it(`should return ${HttpStatusCode.Ok}`, async () => {
    // Arrange
    jest.mocked(axios).mockResolvedValueOnce({
      data: mockMdmResponse,
      status: HttpStatusCode.Ok,
    });

    // Act
    await getByCompaniesHouseIndustryCode(req, res);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(0);

    expect(axios).toHaveBeenCalledTimes(1);
    expect(axios).toHaveBeenLastCalledWith({
      method: 'get',
      url: `${APIM_MDM_URL}v2/ods/ukef-industry-code/by-companies-house-industry-code/${mockCompaniesHouseIndustryCode}`,
      headers,
    });

    expect(res._getStatusCode()).toBe(HttpStatusCode.Ok);
    expect(res._getData()).toEqual(mockMdmResponse);
  });
});
