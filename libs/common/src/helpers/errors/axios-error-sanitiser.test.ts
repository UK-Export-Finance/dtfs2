import { AxiosError, AxiosHeaders } from 'axios';
import { axiosErrorSanitiser } from './axios-error-sanitiser';

describe('axiosErrorSanitiser', () => {
  it('should include Axios request and response details without headers', () => {
    // Arrange
    const config = {
      headers: new AxiosHeaders({ Authorization: 'Bearer test-token', 'x-api-key': 'test-key' }),
      url: '/v1/deals',
      baseURL: 'http://example.test',
      params: { page: 0 },
      method: 'post',
      data: '{"name":"example"}',
    };

    const response = { data: 'Unauthorized', status: 401, statusText: 'Unauthorized', headers: {}, config };
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    const expected = {
      url: '/v1/deals',
      baseURL: 'http://example.test',
      params: { page: 0 },
      method: 'post',
      requestData: '{"name":"example"}',
      data: 'Unauthorized',
      status: 401,
      responseStatus: 401,
      code: 'ERR_BAD_REQUEST',
    };

    expect(result).toEqual(expected);
    expect(JSON.stringify(result)).not.toContain('test-token');
    expect(JSON.stringify(result)).not.toContain('test-key');
  });

  it('should preserve missing response details for a network error', () => {
    // Arrange
    const error = new AxiosError('Connection failed', 'ECONNREFUSED');

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    expect(result.status).toBeUndefined();
    expect(result.responseStatus).toBeUndefined();
    expect(result.data).toBeUndefined();
    expect(result.code).toBe('ECONNREFUSED');
  });
});
