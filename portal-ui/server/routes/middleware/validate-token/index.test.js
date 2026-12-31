const api = require('../../../api');
const validateToken = require('.');

jest.mock('../../../api', () => ({
  validateToken: jest.fn(),
}));

jest.mock('../../../utils/destroy-session-and-redirect-to-start', () => jest.fn());

describe('validateToken', () => {
  it('should mark authenticated responses as not cacheable', async () => {
    // Arrange
    api.validateToken.mockResolvedValue(true);

    const req = { session: { userToken: 'user-token' } };
    const res = { setHeader: jest.fn() };
    const next = jest.fn();

    // Act
    await validateToken(req, res, next);

    // Assert
    expect(res.setHeader).toHaveBeenNthCalledWith(1, 'Cache-Control', 'no-store');
    expect(next).toHaveBeenCalled();
  });
});
