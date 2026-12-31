const { publicKey } = require('../config');

/**
 * Publishes the token-signing public key as a JWKS. Its key ID matches the JWT
 * header returned by the token endpoint; no private key material is exposed.
 */
const discoveryKeysHandler = (_req, res) => {
  res.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'ukef-jwt-key-1', use: 'sig', alg: 'RS256' }] });
};

module.exports = { discoveryKeysHandler };
