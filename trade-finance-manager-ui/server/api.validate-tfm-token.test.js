const { HttpStatusCode } = require('axios');
const { API_ERROR_CODE, TIMEOUT } = require('@ukef/dtfs2-common');
const { axiosMock } = require('@ukef/dtfs2-common/test-helpers/axios-mock-adapter');
const api = require('./api');

const url = `${process.env.TFM_API_URL}/v1/validate`;

afterEach(() => {
  axiosMock.reset();
});

describe('validateTfmToken', () => {
  it('should return true for a valid token and send it as the authorization header', async () => {
    // Arrange
    axiosMock.onGet(url).reply(HttpStatusCode.NoContent);

    // Act
    await expect(api.validateTfmToken('Bearer valid-token')).resolves.toBe(true);

    // Assert
    expect(axiosMock.history.get[0].headers.Authorization).toEqual('Bearer valid-token');
  });

  it('should return false for an unauthorized token', async () => {
    // Arrange
    axiosMock.onGet(url).reply(HttpStatusCode.Unauthorized, { code: API_ERROR_CODE.TFM_TOKEN_REJECTED });

    // Act & Assert
    await expect(api.validateTfmToken('Bearer invalid-token')).resolves.toBe(false);
  });

  it.each(['Unauthorised', { code: 'OTHER_ERROR' }, undefined])(
    `should throw for a ${HttpStatusCode.Unauthorized} without an explicit JWT rejection: %s`,
    async (body) => {
      // Arrange
      axiosMock.onGet(url).reply(HttpStatusCode.Unauthorized, body);

      // Act & Assert
      await expect(api.validateTfmToken('Bearer secret-token')).rejects.toThrow(`Failed to validate TFM user token (status: ${HttpStatusCode.Unauthorized})`);
    },
  );

  it('should throw a sanitized error for an API failure', async () => {
    // Arrange
    axiosMock.onGet(url).reply(HttpStatusCode.InternalServerError);

    // Act & Assert
    await expect(api.validateTfmToken('Bearer secret-token')).rejects.toThrow(
      `Failed to validate TFM user token (status: ${HttpStatusCode.InternalServerError})`,
    );
  });

  it('should apply a timeout and reject when token validation times out', async () => {
    // Arrange
    axiosMock.onGet(url).timeout();

    // Act
    const result = api.validateTfmToken('Bearer secret-token');

    // Assert
    await expect(result).rejects.toThrow('Failed to validate TFM user token (status: unavailable)');
    expect(axiosMock.history.get[0].timeout).toBe(TIMEOUT.MEDIUM);
  });
});
