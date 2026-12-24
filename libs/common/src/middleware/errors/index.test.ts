import httpMocks from 'node-mocks-http';
import { AxiosError, AxiosHeaders, HttpStatusCode } from 'axios';
import { format } from 'node:util';
import { errors } from './index';

describe('errors', () => {
  const nextSpy = jest.fn();
  const { req, res } = httpMocks.createMocks({ url: '/valid' });

  console.error = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    req.route = undefined;
  });

  it('should render specified path with no options', () => {
    // Arrange
    const mockPath = 'partials/problem_with_service_page.njk';
    const mockError = new Error('Invalid CSRF');
    const middleware = errors(mockPath);

    // Act
    middleware(mockError, req, res, nextSpy);

    // Assert
    expect(nextSpy).toHaveBeenCalledTimes(1);

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('❌ An error has occurred for the requested URI `%s` %o', '[route unavailable]', new Error('Invalid CSRF'));
    expect(jest.mocked(console.error).mock.calls[0]?.[2]).toBe(mockError);

    expect(res._getStatusCode()).toBe(HttpStatusCode.BadRequest);
    expect(res._getRenderView()).toBe(mockPath);
    expect(res._getRenderData()).toBeUndefined();
  });

  it('should render specified path with no options', () => {
    // Arrange
    const mockPath = 'partials/problem_with_service_page.njk';
    const mockOptions = {
      user: {
        name: 'A',
      },
    };
    const mockError = new Error('Invalid CSRF');
    const middleware = errors(mockPath, mockOptions);

    // Act
    middleware(mockError, req, res, nextSpy);

    // Assert
    expect(nextSpy).toHaveBeenCalledTimes(1);

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith('❌ An error has occurred for the requested URI `%s` %o', '[route unavailable]', new Error('Invalid CSRF'));

    expect(res._getStatusCode()).toBe(HttpStatusCode.BadRequest);
    expect(res._getRenderView()).toBe(mockPath);
    expect(res._getRenderData()).toBe(mockOptions);
  });

  it('should sanitise an Axios error in the log without changing the original error or response', () => {
    // Arrange
    const mockPath = 'partials/problem_with_service_page.njk';
    req.url = '/reset-password/path-credential?token=query-credential';
    req.route = { path: '/reset-password/:pwdResetToken' };
    nextSpy.mockImplementationOnce(() => {
      req.route = undefined;
    });
    const config = { url: '/v1/reset-password/path-credential', headers: new AxiosHeaders({ Authorization: 'Bearer credential' }) };
    const response = { status: 401, statusText: 'Unauthorized', headers: {}, config, data: { token: 'response credential', code: 'UPSTREAM_FAILURE' } };
    const mockError = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);
    const middleware = errors(mockPath);

    // Act
    middleware(mockError, req, res, nextSpy);

    // Assert
    expect(nextSpy).toHaveBeenCalledTimes(1);
    expect(nextSpy).toHaveBeenCalledWith();

    expect(console.error).toHaveBeenNthCalledWith(
      1,
      '❌ An error has occurred for the requested URI `%s` %o',
      '/reset-password/:pwdResetToken',
      expect.objectContaining({ url: '/reset-password/:pwdResetToken', responseStatus: 401, data: { token: '[REDACTED]', code: 'UPSTREAM_FAILURE' } }),
    );

    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('Bearer credential');
    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('response credential');
    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('path-credential');
    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('query-credential');

    expect(mockError.config).toBe(config);
    expect(mockError.response).toBe(response);

    expect(config.headers.get('Authorization')).toBe('Bearer credential');
    expect(response.data.token).toBe('response credential');

    expect(res._getStatusCode()).toBe(HttpStatusCode.BadRequest);
    expect(res._getRenderView()).toBe(mockPath);
    expect(res._getRenderData()).toBeUndefined();
  });

  it('should omit request and Axios URLs when the route is unavailable', () => {
    // Arrange
    req.url = '/reset-password/path-credential?token=query-credential';

    const error = new AxiosError('Network error', 'ERR_NETWORK', {
      url: '/v1/reset-password/path-credential',
      headers: new AxiosHeaders(),
    });

    // Act
    errors('error.njk')(error, req, res, nextSpy);

    // Assert
    expect(console.error).toHaveBeenCalledWith(
      '❌ An error has occurred for the requested URI `%s` %o',
      '[route unavailable]',
      expect.objectContaining({ url: '[route unavailable]' }),
    );

    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('path-credential');
    expect(format('%o', jest.mocked(console.error).mock.calls)).not.toContain('query-credential');
  });
});
