const { axiosMock } = require('@ukef/dtfs2-common/test-helpers/axios-mock-adapter');
const api = require('./api');

const url = `${process.env.TFM_API_URL}/v1/validate`;

afterEach(() => {
  axiosMock.reset();
});

describe('validateTfmToken', () => {
  it('should return true for a valid token and send it as the authorization header', async () => {
    axiosMock.onGet(url).reply(204);

    await expect(api.validateTfmToken('Bearer valid-token')).resolves.toBe(true);

    expect(axiosMock.history.get[0].headers.Authorization).toEqual('Bearer valid-token');
  });

  it('should return false for an unauthorized token', async () => {
    axiosMock.onGet(url).reply(401);

    await expect(api.validateTfmToken('Bearer invalid-token')).resolves.toBe(false);
  });

  it('should throw a sanitized error for an API failure', async () => {
    axiosMock.onGet(url).reply(500);

    await expect(api.validateTfmToken('Bearer secret-token')).rejects.toThrow('Failed to validate TFM user token (status: 500)');
  });
});
