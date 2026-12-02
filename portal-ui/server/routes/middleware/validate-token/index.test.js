const api = require('../../../api');
const validateToken = require('.');

jest.mock('../../../api', () => ({
  validateToken: jest.fn(),
}));

jest.mock('../../../utils/destroy-session-and-redirect-to-start', () => jest.fn());

describe('validateToken', () => {
  it('marks authenticated responses as not cacheable', async () => {
    api.validateToken.mockResolvedValue(true);

    const req = { session: { userToken: 'user-token' } };
    const res = { setHeader: jest.fn() };
    const next = jest.fn();

    await validateToken(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(next).toHaveBeenCalled();
  });
});
