import { AxiosError, AxiosHeaders } from 'axios';
import { exceptionHandlers } from './global-handlers';

describe('exceptionHandlers', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should register handlers for unhandled rejections and uncaught exceptions', () => {
    // Arrange
    const processSpy = jest.spyOn(process, 'on').mockImplementation(() => process);

    // Act
    exceptionHandlers();

    // Assert
    expect(processSpy).toHaveBeenCalledTimes(2);
    expect(processSpy).toHaveBeenCalledWith('unhandledRejection', expect.any(Function));
    expect(processSpy).toHaveBeenCalledWith('uncaughtException', expect.any(Function));
  });

  describe.each([
    { event: 'unhandledRejection', message: 'An unhandled promise rejection was caught %o' },
    { event: 'uncaughtException', message: 'An uncaught exception was caught %o' },
  ])('$event handler', ({ event, message }) => {
    it('should log sanitised Axios error details without headers', () => {
      // Arrange
      const processSpy = jest.spyOn(process, 'on').mockImplementation(() => process);
      const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const config = {
        url: '/v1/deals',
        method: 'get',
        headers: new AxiosHeaders({ Authorization: 'Bearer test-token', 'x-api-key': 'test-key' }),
      };
      const response = { status: 401, statusText: 'Unauthorized', data: 'Unauthorized', headers: {}, config };
      const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, response);

      exceptionHandlers();
      const listener = processSpy.mock.calls.find(([name]) => name === event)?.[1];

      // Act
      expect(listener).toBeDefined();
      listener?.(error);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        message,
        expect.objectContaining({ url: '/v1/deals', method: 'get', code: 'ERR_BAD_REQUEST', responseStatus: 401, data: 'Unauthorized' }),
      );
      expect(JSON.stringify(logSpy.mock.calls)).not.toContain('test-token');
      expect(JSON.stringify(logSpy.mock.calls)).not.toContain('test-key');
    });

    it('should log a non-Axios error unchanged', () => {
      // Arrange
      const processSpy = jest.spyOn(process, 'on').mockImplementation(() => process);
      const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Unexpected error');

      exceptionHandlers();
      const listener = processSpy.mock.calls.find(([name]) => name === event)?.[1];

      // Act
      expect(listener).toBeDefined();
      listener?.(error);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(message, error);
    });
  });
});
