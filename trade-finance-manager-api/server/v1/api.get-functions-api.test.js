const axios = require('axios');
const { format } = require('node:util');
const api = require('./api');

jest.mock('axios', () => {
  const actual = jest.requireActual('axios');
  return Object.assign(jest.fn(), actual);
});

describe('getFunctionsAPI', () => {
  it('should omit the Durable Functions access key from Axios error logs', async () => {
    // Arrange
    const url = 'https://functions.example.test/status?code=durable-credential';

    const config = { url, baseURL: 'https://functions.example.test/?code=base-credential', headers: new axios.AxiosHeaders() };

    const error = new axios.AxiosError('Request failed', 'ERR_BAD_RESPONSE', config);
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    axios.mockRejectedValueOnce(error);

    // Act
    const result = await api.getFunctionsAPI(url);

    // Assert
    expect(axios).toHaveBeenCalledWith({ method: 'get', url });
    expect(logSpy).toHaveBeenCalledWith(
      'Unable to getFunctionsAPI %o',
      expect.objectContaining({ url: '[URL omitted]', baseURL: '[URL omitted]', code: 'ERR_BAD_RESPONSE' }),
    );

    expect(format('%o', logSpy.mock.calls)).not.toContain('durable-credential');
    expect(format('%o', logSpy.mock.calls)).not.toContain('base-credential');

    expect(result).toEqual({ status: 'ERR_BAD_RESPONSE', data: 'Failed to get functions API' });
    expect(error.config).toBe(config);
    logSpy.mockRestore();
  });
});
