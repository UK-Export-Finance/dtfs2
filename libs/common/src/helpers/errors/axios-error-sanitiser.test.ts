import { AxiosError, AxiosHeaders } from 'axios';
import { Readable } from 'node:stream';
import { format } from 'node:util';
import httpMocks from 'node-mocks-http';
import { axiosErrorSanitiser, getSafeRequestContext, getSafeRoute, redactSensitiveValues, sanitiseErrorForLogging } from './axios-error-sanitiser';

describe('getSafeRoute', () => {
  it.each([
    { route: { path: '/reset-password/:token' }, expected: '/reset-password/:token' },
    { route: undefined, expected: '[route unavailable]' },
    { route: null, expected: '[route unavailable]' },
    { route: { path: /reset-password/ }, expected: '[route unavailable]' },
  ])('should return the route template or a safe fallback', ({ route, expected }) => {
    // Arrange
    const { req } = httpMocks.createMocks({ url: '/reset-password/credential?token=credential' });
    req.route = route;

    // Act
    const result = getSafeRoute(req);

    // Assert
    expect(result).toBe(expected);
  });
});

describe('getSafeRequestContext', () => {
  it('should include the method and first two path segments while omitting credentials and query strings', () => {
    // Arrange
    const request = {
      method: 'post',
      originalUrl: '/v1/users/reset-password/credential?token=query-credential',
    };

    // Act
    const result = getSafeRequestContext(request);

    // Assert
    expect(result).toBe('POST /v1/users');
    expect(format('%o', result)).not.toContain('credential');
  });

  it('should use the URL when originalUrl is unavailable', () => {
    // Arrange
    const request = { method: 'get', url: '/login/sign-in-link?t=credential' };

    // Act
    const result = getSafeRequestContext(request);

    // Assert
    expect(result).toBe('GET /login/sign-in-link');
  });

  it.each([
    { method: 'get', originalUrl: '/reset-password/reset-credential?token=query-credential#fragment-credential' },
    { method: 'post', url: '/reset-password/reset-credential' },
  ])('should omit the Portal UI reset token for $method requests', (request) => {
    // Arrange
    const expected = `${request.method.toUpperCase()} /reset-password`;

    // Act
    const result = getSafeRequestContext(request);

    // Assert
    expect(result).toBe(expected);
    expect(format('%o', result)).not.toContain('credential');
  });

  it.each(['RESET-PASSWORD', 'Reset-Password'])('should omit the reset token for a %s path', (path) => {
    // Arrange
    const request = { method: 'get', originalUrl: `/${path}/reset-credential` };

    // Act
    const result = getSafeRequestContext(request);

    // Assert
    expect(result).toBe(`GET /${path}`);
    expect(result).not.toContain('reset-credential');
  });
});

describe('redactSensitiveValues', () => {
  it('should redact keys containing a sensitive name regardless of case without modifying the original', () => {
    // Arrange
    const input = {
      newPassword: 'a password',
      ACCESS_TOKEN: 'a token',
      username: 'a user',
    };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual({ newPassword: '[REDACTED]', ACCESS_TOKEN: '[REDACTED]', username: 'a user' });
    expect(input.newPassword).toBe('a password');
    expect(input.ACCESS_TOKEN).toBe('a token');
  });

  it('should redact nested objects and arrays without modifying the input', () => {
    // Arrange
    const input = {
      user: { username: 'a user', password: 'a password' },
      requests: [{ signInOTPCode: '123456', details: { token: 'a token', name: 'example' } }],
    };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual({
      user: { username: 'a user', password: '[REDACTED]' },
      requests: [{ signInOTPCode: '[REDACTED]', details: { token: '[REDACTED]', name: 'example' } }],
    });

    expect(input.user.password).toBe('a password');
    expect(input.requests[0]?.details.token).toBe('a token');
  });

  it('should redact validation values for sensitive paths while preserving other values', () => {
    // Arrange
    const input = {
      errors: [
        { type: 'field', path: 'signInOTP', value: ' 123456 ', msg: 'Invalid code' },
        { type: 'field', path: 'signInToken', value: 'credential', msg: 'Invalid token' },
        { type: 'field', path: 'account.password', value: 'credential', msg: 'Invalid value' },
        { type: 'field', path: 'username', value: 'a user', msg: 'Invalid username' },
        { path: null, value: 'another value' },
        { path: '/login/sign-in-link/credential', value: 'another credential' },
      ],
    };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual({
      errors: [
        { type: 'field', path: 'signInOTP', value: '[REDACTED]', msg: 'Invalid code' },
        { type: 'field', path: 'signInToken', value: '[REDACTED]', msg: '[REDACTED]' },
        { type: 'field', path: 'account.password', value: '[REDACTED]', msg: 'Invalid value' },
        { type: 'field', path: 'username', value: 'a user', msg: 'Invalid username' },
        { path: null, value: 'another value' },
        { path: '[REDACTED]', value: '[REDACTED]' },
      ],
    });

    expect(input.errors[0]?.value).toBe(' 123456 ');
  });

  it('should redact validation values for sensitive paths in JSON strings', () => {
    // Arrange
    const input = JSON.stringify({ errors: [{ type: 'field', path: 'signInOTP', value: ' 123456 ' }] });

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toBe(JSON.stringify({ errors: [{ type: 'field', path: 'signInOTP', value: '[REDACTED]' }] }));
  });

  it('should handle circular references while retaining repeated non-circular objects', () => {
    // Arrange
    const shared = { name: 'example' };
    const input: Record<string, unknown> = { first: shared, second: shared };
    input.self = input;

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toHaveProperty('first', shared);
    expect(result).toHaveProperty('second', shared);
    expect(result).toHaveProperty('self', result);

    expect(input.self).toBe(input);
  });

  it('should omit stream-like objects without invoking their pipe method', () => {
    // Arrange
    const stream = { pipe: jest.fn(), contents: 'private file contents' };
    const input = { description: 'supporting document', file: stream };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual({ description: 'supporting document', file: '[REDACTED]' });
    expect(stream.pipe).not.toHaveBeenCalled();
    expect(input.file).toBe(stream);
  });

  it('should preserve payload fields when pipe is not a function', () => {
    // Arrange
    const input = { pipe: 'example', description: 'supporting document' };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual(input);
  });

  it('should preserve unstructured text and non-plain objects unless they contain obvious sensitive names', () => {
    // Arrange
    const file = Buffer.from('sensitive upload');
    const headers = new AxiosHeaders({ Authorization: 'Bearer credential' });
    const input = { file, headers, message: 'Password=secret', status: 'Unauthorized' };

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual({ file, headers: '[REDACTED]', message: '[REDACTED]', status: 'Unauthorized' });

    expect(redactSensitiveValues('password=secret')).toBe('[REDACTED]');
    expect(redactSensitiveValues('{"password":')).toBe('[REDACTED]');
    expect(redactSensitiveValues('Unauthorized')).toBe('Unauthorized');
  });

  describe.each([
    { name: 'Buffer', binary: Buffer.from('upload') },
    { name: 'typed array', binary: new Uint8Array([1, 2, 3]) },
    { name: 'DataView', binary: new DataView(new ArrayBuffer(8)) },
    { name: 'ArrayBuffer', binary: new ArrayBuffer(8) },
  ])('with a $name', ({ binary }) => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should preserve binary data without enumerating its keys', () => {
      // Arrange
      const keysSpy = jest.spyOn(Object, 'keys');

      // Act
      const result = redactSensitiveValues(binary);

      // Assert
      expect(result).toBe(binary);
      expect(keysSpy).not.toHaveBeenCalledWith(binary);
    });

    it('should redact binary data under a sensitive key', () => {
      // Arrange
      const input = { file: binary, password: binary };

      // Act
      const result = redactSensitiveValues(input);

      // Assert
      expect(result).toEqual({ file: binary, password: '[REDACTED]' });
      expect(input.password).toBe(binary);
    });
  });

  it('should preserve missing and non-string scalar values', () => {
    // Arrange
    const input = [undefined, null, false, 0];

    // Act
    const result = redactSensitiveValues(input);

    // Assert
    expect(result).toEqual(input);
    expect(redactSensitiveValues(undefined)).toBeUndefined();
  });
});

describe('axiosErrorSanitiser', () => {
  it('should omit multipart payloads from failed file uploads without modifying the request', () => {
    // Arrange
    const formData = new FormData();
    formData.append('file', new Blob(['private file contents']), 'private-document.pdf');
    formData.append('description', 'private multipart field');
    const config = { headers: new AxiosHeaders(), data: formData };
    const error = new AxiosError('Upload failed', 'ERR_NETWORK', config);

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    expect(result.requestData).toBe('[REDACTED]');
    expect(format('%o', result)).not.toContain('private');

    expect(error.config?.data).toBe(formData);
    expect(formData.get('description')).toBe('private multipart field');
  });

  it('should omit stream request payloads without modifying the request', () => {
    // Arrange
    const stream = Readable.from(['private stream contents']);
    const config = { headers: new AxiosHeaders(), data: stream };
    const error = new AxiosError('Upload failed', 'ERR_NETWORK', config);

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    expect(result.requestData).toBe('[REDACTED]');
    expect(format('%o', result)).not.toContain('private stream contents');

    expect(error.config?.data).toBe(stream);
    expect(stream.destroyed).toBe(false);
  });

  it('should redact serialised request data and nested response fields', () => {
    // Arrange
    const config = {
      headers: new AxiosHeaders(),
      params: { filter: { accessToken: 'query token', page: 1 } },
      data: '{"username":"a user","password":"a password","details":[{"signInOTPCode":"123456"}]}',
    };

    const response = { data: { user: { token: 'response token', name: 'example' } }, status: 401, statusText: 'Unauthorized', headers: {}, config };

    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    expect(result.params).toEqual({ filter: { accessToken: '[REDACTED]', page: 1 } });

    expect(result.requestData).toBe('{"username":"a user","password":"[REDACTED]","details":[{"signInOTPCode":"[REDACTED]"}]}');

    expect(result.data).toEqual({ user: { token: '[REDACTED]', name: 'example' } });
    expect(config.data).toContain('a password');

    expect(response.data.user.token).toBe('response token');
  });

  it('should omit streamed responses containing request credentials', () => {
    // Arrange
    const config = { headers: new AxiosHeaders(), responseType: 'stream' as const };
    const stream = Object.assign(Readable.from([]), {
      req: { headers: { Authorization: 'Bearer stream-token', 'x-api-key': 'stream-api-key' } },
    });
    const response = { data: stream, status: 401, statusText: 'Unauthorized', headers: {}, config };
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);

    // Act
    const result = axiosErrorSanitiser(error);

    // Assert
    expect(result.data).toBe('[stream omitted]');

    expect(format('%o', result)).not.toContain('stream-token');
    expect(format('%o', result)).not.toContain('stream-api-key');

    expect(error.response?.data).toBe(stream);
  });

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

  describe('sanitiseErrorForLogging', () => {
    it('should omit Axios headers without modifying the original error', () => {
      // Arrange
      const config = { url: '/email', headers: new AxiosHeaders({ 'x-api-key': 'test-key' }) };
      const response = { status: 401, statusText: 'Unauthorized', data: 'Unauthorized', headers: {}, config };
      const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);

      // Act
      const result = sanitiseErrorForLogging(error);

      // Assert
      expect(result).toEqual(expect.objectContaining({ url: '/email', responseStatus: 401, code: 'ERR_BAD_REQUEST' }));

      expect(JSON.stringify(result)).not.toContain('test-key');

      expect(error.config?.headers.get('x-api-key')).toBe('test-key');
      expect(error.response).toBe(response);
    });

    it('should preserve non-Axios errors', () => {
      // Arrange
      const error = new Error('Unexpected error');

      // Act
      const result = sanitiseErrorForLogging(error);

      // Assert
      expect(result).toBe(error);
    });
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
