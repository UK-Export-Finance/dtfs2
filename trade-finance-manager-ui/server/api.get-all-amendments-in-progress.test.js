const { HttpStatusCode } = require('axios');
const { axiosMock } = require('@ukef/dtfs2-common/test-helpers/axios-mock-adapter');
const api = require('./api');

afterEach(() => {
  axiosMock.reset();
  jest.restoreAllMocks();
});

describe('getAllAmendmentsInProgress', () => {
  it('should reject when the amendments endpoint returns an error', async () => {
    // Arrange
    const url = `${process.env.TFM_API_URL}/v1/amendments/in-progress`;

    const consoleErrorMock = jest.spyOn(console, 'error').mockImplementation();

    axiosMock.onGet(url).reply(HttpStatusCode.InternalServerError);

    // Act
    const result = api.getAllAmendmentsInProgress('userToken');

    // Assert
    await expect(result).rejects.toMatchObject({ response: { status: HttpStatusCode.InternalServerError } });

    expect(axiosMock.history.get[0].headers.Authorization).toEqual('userToken');

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Unable to get the amendments in progress %o',
      expect.objectContaining({ url, responseStatus: HttpStatusCode.InternalServerError }),
    );
  });
});
