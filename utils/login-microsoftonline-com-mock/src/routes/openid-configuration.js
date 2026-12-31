const { tenantId, cloudInstance, browserUrl } = require('../config');

/**
 * Supplies MSAL's OpenID discovery metadata. Browser authorization points to
 * the host-visible HTTP account picker; token/key requests use HTTPS and the
 * Microsoft hostname, which Docker resolves to the mock via its network alias.
 */
const openidConfigurationHandler = (_req, res) => {
  res.json({
    token_endpoint: `${cloudInstance}/${tenantId}/oauth2/v2.0/token`,
    authorization_endpoint: `${browserUrl}/${tenantId}/oauth2/v2.0/authorize`,
    jwks_uri: `${cloudInstance}/${tenantId}/discovery/v2.0/keys`,
    issuer: `${cloudInstance}/${tenantId}/v2.0`,
    response_types_supported: ['code'],
    response_modes_supported: ['form_post'],
    subject_types_supported: ['pairwise'],
    id_token_signing_alg_values_supported: ['RS256'],
    token_endpoint_auth_methods_supported: ['client_secret_post'],
    scopes_supported: ['openid', 'profile', 'email'],
  });
};

module.exports = { openidConfigurationHandler };
