const { redirectUri } = require('../config');
const { TEST_USERS } = require('../users');
const { escapeHtml } = require('../escape-html');

/**
 * Validates the selected mock account and returns an auto-submitting form to
 * TFM's fixed SSO callback. The account ID acts as the mock authorization code;
 * the original state is HTML-escaped and returned for TFM/MSAL validation.
 * Unknown accounts or a missing/non-string state receive HTTP 400.
 */
const loginRedirectFormHandler = (req, res) => {
  const code = req.query['user-id'];

  if (!Object.values(TEST_USERS).some(({ id }) => id === code) || typeof req.query.state !== 'string') {
    console.error('SSO mock received an invalid login redirect');
    return res.status(400).send('Invalid user or state');
  }

  // Autosubmit back to calling website using POST
  return res.send(`
    <form method="post" action="${redirectUri}">
      <input type="hidden" name="code" value="${code}">
      <input type="hidden" name="state" value="${escapeHtml(req.query.state)}">
      <input type="submit" value="Redirect back">
    </form>
    <script>document.getElementsByTagName("form")[0].submit();</script>`);
};

module.exports = { loginRedirectFormHandler };
