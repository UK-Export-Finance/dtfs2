const jwt = require('jsonwebtoken');
const { TEST_USERS } = require('../users');
const { tenantId, clientId, cloudInstance, privateKey } = require('../config');

/**
 * Exchanges a known mock account ID for a one-hour RS256-signed JWT containing
 * the identity, verified email and team-role claims required by DTFS SSO.
 * The same JWT is returned as both the access token and ID token.
 * Unknown codes or grants other than authorization_code receive invalid_grant.
 * This local mock does not implement real authorization-code issuance or expiry.
 */
const oauth2TokenHandler = (req, res) => {
  const user = Object.values(TEST_USERS).find(({ id }) => id === req.body.code);

  if (req.body.grant_type !== 'authorization_code' || !user) {
    console.error('SSO mock received an invalid authorization code or grant type');
    return res.status(400).json({ error: 'invalid_grant' });
  }

  const token = jwt.sign(
    {
      sub: user.id,
      oid: user.id,
      tid: tenantId,
      given_name: user.givenName,
      family_name: user.familyName,
      name: `${user.givenName} ${user.familyName}`,
      roles: user.roles,
      preferred_username: user.email,
      verified_primary_email: [user.email],
      ver: '2.0',
    },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: 'ukef-jwt-key-1',
      audience: clientId,
      issuer: `${cloudInstance}/${tenantId}/v2.0`,
      expiresIn: 3600,
    },
  );

  return res.json({
    token_type: 'Bearer',
    scope: 'openid profile email',
    expires_in: 3600,
    access_token: token,
    id_token: token,
  });
};

module.exports = { oauth2TokenHandler };
