import { AxiosError, AxiosHeaders } from 'axios';
import { taskWithErrorLogging } from './scheduler.helpers';

describe('taskWithErrorLogging', () => {
  it('should omit Axios headers from logs and rethrow the original error', async () => {
    // Arrange
    const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', {
      url: '/email',
      headers: new AxiosHeaders({ 'x-api-key': 'test-key' }),
    });
    const task = jest.fn().mockRejectedValue(error);
    const log = jest.spyOn(console, 'error').mockImplementation();

    try {
      // Act
      const result = taskWithErrorLogging('test job', task)(new Date());

      // Assert
      await expect(result).rejects.toBe(error);

      expect(log).toHaveBeenCalledWith(
        "An error occurred running job '%s' %o",
        'test job',
        expect.objectContaining({ url: '/email', code: 'ERR_BAD_REQUEST' }),
      );

      expect(JSON.stringify(log.mock.calls)).not.toContain('test-key');
    } finally {
      log.mockRestore();
    }
  });
});
