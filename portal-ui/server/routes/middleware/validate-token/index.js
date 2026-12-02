const api = require('../../../api');
const destroySessionAndRedirectToStart = require('../../../utils/destroy-session-and-redirect-to-start');
/**
 * Global middleware to validate user session
 * @param {object} req Request object
 * @param {object} res Response object
 * @param {object} next Next object
 */
const validateToken = async (req, res, next) => {
  /**
   * Mark the response as not cacheable to prevent storing authenticated content in caches.
   * fixes an issue where authenticated content could be cached by browsers or intermediate caches.
   * eg logging out, pressing back and seeing the dashboard again
   */
  res.setHeader('Cache-Control', 'no-store');

  const { userToken } = req.session;

  if (await api.validateToken(userToken)) {
    next();
  } else {
    destroySessionAndRedirectToStart(req, res);
  }
};

module.exports = validateToken;
