import { AxiosError, AxiosHeaders } from 'axios';
import { sendEmail } from '.';
import externalApi from '../../external-api/api';

jest.mock('../../external-api/api');

describe('sendEmail', () => {
  let sendEmailSpy = jest.fn();

  const template = 'template';
  const email = 'test@test.com';
  const emailVariables = { variable: 'value' };

  beforeEach(() => {
    sendEmailSpy = jest.fn(() => Promise.resolve({}));
    externalApi.sendEmail = sendEmailSpy;
  });

  describe('when externalApi.sendEmail errors', () => {
    beforeEach(() => {
      jest.mocked(externalApi.sendEmail).mockRejectedValue(new Error());
    });

    it('should throw an error', async () => {
      await expect(sendEmail(template, email, emailVariables)).rejects.toThrow(new Error());
    });

    it('should log an Axios error without its headers and rethrow the original error', async () => {
      // Arrange
      const error = new AxiosError('Request failed', 'ERR_BAD_REQUEST', {
        url: '/email',
        headers: new AxiosHeaders({ 'x-api-key': 'test-key' }),
      });

      jest.mocked(externalApi.sendEmail).mockRejectedValue(error);

      const log = jest.spyOn(console, 'error').mockImplementation();

      try {
        // Act
        const result = sendEmail(template, email, emailVariables);

        // Assert
        await expect(result).rejects.toBe(error);
        expect(log).toHaveBeenCalledWith('DTFS-Central API - Failed to send email %o', expect.objectContaining({ url: '/email', code: 'ERR_BAD_REQUEST' }));

        expect(JSON.stringify(log.mock.calls)).not.toContain('test-key');
        expect(error.config?.headers.get('x-api-key')).toBe('test-key');
      } finally {
        log.mockRestore();
      }
    });
  });

  describe('when an email is successfully sent', () => {
    it('should call externalApi.sendEmail once', async () => {
      await sendEmail(template, email, emailVariables);

      expect(sendEmailSpy).toHaveBeenCalledTimes(1);
    });

    it('should call externalApi.sendEmail with correct variables', async () => {
      await sendEmail(template, email, emailVariables);

      expect(sendEmailSpy).toHaveBeenCalledWith(template, email, emailVariables);
    });
  });
});
