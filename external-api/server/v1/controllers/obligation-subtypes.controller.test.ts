import axios, { HttpStatusCode } from 'axios';
import * as dotenv from 'dotenv';
import { HEADERS } from '@ukef/dtfs2-common';
import { Request, Response } from 'express';
import httpMocks, { MockRequest, MockResponse } from 'node-mocks-http';
import { findAll } from './obligation-subtypes.controller';

dotenv.config({ quiet: true });

const { APIM_MDM_VALUE, APIM_MDM_KEY, APIM_MDM_URL } = process.env;
const headers = {
  [HEADERS.CONTENT_TYPE.KEY]: HEADERS.CONTENT_TYPE.VALUES.JSON,
  [String(APIM_MDM_KEY)]: APIM_MDM_VALUE,
};

const mockMdmResponse = [
  {
    type: 'Obligation Sub-Type',
    typeCode: 'obligationSubtype',
    code: 'OST012',
    description: 'BSS Advance Payment Guarantee',
    isActive: true,
  },
  {
    type: 'Obligation Sub-Type',
    typeCode: 'obligationSubtype',
    code: 'OST013',
    description: 'BSS Performance Bond',
    isActive: true,
  },
  {
    type: 'Obligation Sub-Type',
    typeCode: 'obligationSubtype',
    code: 'OST014',
    description: 'BSS Bid Bond',
    isActive: true,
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

    expect(console.error).toHaveBeenNthCalledWith(1, 'Error calling Obligation Subtypes API, %o', expect.objectContaining({ code: 'ECONNRESET' }));

    expect(console.error).toHaveBeenNthCalledWith(
      2,
      '🚩 Error occurred during obligation subtypes endpoint call %o',
      expect.objectContaining({ message: 'void response received' }),
    );

    expect(mockResponse._getStatusCode()).toBe(HttpStatusCode.InternalServerError);
    expect(mockResponse._getData()).toEqual({ status: HttpStatusCode.InternalServerError, message: 'Error occurred during obligation subtypes endpoint call' });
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
      'Error calling Obligation Subtypes API, %o',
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
      url: `${APIM_MDM_URL}v2/ods/obligation-subtypes`,
      headers,
    });

    expect(mockResponse._getStatusCode()).toBe(HttpStatusCode.Ok);
    expect(mockResponse._getData()).toEqual(mockMdmResponse);
  });
});
