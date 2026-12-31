import axios, { HttpStatusCode } from 'axios';
import * as dotenv from 'dotenv';
import { HEADERS } from '@ukef/dtfs2-common';
import { Request, Response } from 'express';
import httpMocks, { MockRequest, MockResponse } from 'node-mocks-http';
import { findAll } from './credit-risk-ratings.controller';

dotenv.config({ quiet: true });

const { APIM_MDM_VALUE, APIM_MDM_KEY, APIM_MDM_URL } = process.env;
const headers = {
  [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
  [String(APIM_MDM_KEY)]: APIM_MDM_VALUE,
};

const mockMdmResponse = [
  {
    id: 5,
    name: 5,
    description: 'A+',
    createdAt: '2026-01-14T14:15:00.943Z',
    updatedAt: '2026-01-14T14:15:00.943Z',
    effectiveFrom: '2026-01-14T14:15:00.943Z',
    effectiveTo: '9999-12-31T00:00:00.000Z',
  },
  {
    id: 24,
    name: 24,
    description: 'C',
    createdAt: '2026-01-14T14:15:00.943Z',
    updatedAt: '2026-01-14T14:15:00.943Z',
    effectiveFrom: '2026-01-14T14:15:00.943Z',
    effectiveTo: '9999-12-31T00:00:00.000Z',
  },
  {
    id: 26,
    name: 26,
    description: 'D',
    createdAt: '2026-01-14T14:15:00.943Z',
    updatedAt: '2026-01-14T14:15:00.943Z',
    effectiveFrom: '2026-01-14T14:15:00.943Z',
    effectiveTo: '9999-12-31T00:00:00.000Z',
  },
];

let mockRequest: MockRequest<Request>;
let mockResponse: MockResponse<Response>;

jest.mock('axios');

beforeEach(() => {
  jest.spyOn(axios, 'isAxiosError').mockImplementation((value) => jest.requireActual<typeof import('axios')>('axios').isAxiosError(value));
});

describe('findAll', () => {
  beforeEach(() => {
    ({ req: mockRequest, res: mockResponse } = httpMocks.createMocks());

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
    await findAll(mockRequest, mockResponse);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(2);

    expect(console.error).toHaveBeenNthCalledWith(1, 'Error calling Credit Risk Ratings API %o', expect.objectContaining({ code: 'ECONNRESET' }));

    expect(console.error).toHaveBeenNthCalledWith(
      2,
      '🚩 Error occurred during credit risk ratings endpoint call %o',
      expect.objectContaining({ message: 'void response received' }),
    );

    expect(mockResponse._getStatusCode()).toBe(HttpStatusCode.InternalServerError);
    expect(mockResponse._getData()).toEqual({ status: HttpStatusCode.InternalServerError, message: 'Error occurred during credit risk ratings endpoint call' });
  });

  it('should log non-Axios errors without sanitising them', async () => {
    // Arrange
    const error = new Error('Unexpected error');
    jest.mocked(axios).mockRejectedValueOnce(error);

    // Act
    await findAll(mockRequest, mockResponse);

    // Assert
    expect(console.error).toHaveBeenNthCalledWith(1, 'Error calling Credit Risk Ratings API %o', error);
    expect(mockResponse._getStatusCode()).toBe(HttpStatusCode.InternalServerError);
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
    await findAll(mockRequest, mockResponse);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      'Error calling Credit Risk Ratings API %o',
      expect.objectContaining({ responseStatus: mockAxiosError.response.status, data: mockAxiosError.response.data }),
    );

    expect(mockResponse._getStatusCode()).toBe(mockAxiosError.response.status);
    expect(mockResponse._getData()).toEqual(mockAxiosError.response.data);
  });

  it(`should return ${HttpStatusCode.Ok}`, async () => {
    // Arrange
    jest.mocked(axios).mockResolvedValueOnce({
      data: mockMdmResponse,
      status: HttpStatusCode.Ok,
    });

    // Act
    await findAll(mockRequest, mockResponse);

    // Assert
    expect(console.error).toHaveBeenCalledTimes(0);

    expect(axios).toHaveBeenCalledTimes(1);
    expect(axios).toHaveBeenLastCalledWith({
      method: 'get',
      url: `${APIM_MDM_URL}v2/dom/credit-risk-ratings`,
      headers,
    });

    expect(mockResponse._getStatusCode()).toBe(HttpStatusCode.Ok);
    expect(mockResponse._getData()).toEqual(mockMdmResponse);
  });
});
