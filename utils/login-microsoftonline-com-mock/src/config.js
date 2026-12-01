const { generateKeyPairSync } = require('node:crypto');
const path = require('node:path');

/**
 * Local mock identities, endpoints and certificate location. The tenant/client
 * IDs must match the mock Compose override; these are not real Entra credentials.
 */
const tenantId = '00000000-0000-4000-8000-000000000001';
const clientId = '00000000-0000-4000-8000-000000000002';

const cloudInstance = 'https://login.microsoftonline.com';
// browser URL for the local SSO mock web interface
const browserUrl = 'http://localhost:3011';
const redirectUri = 'http://localhost:5003/auth/sso-redirect';

const certificateDirectory = path.resolve(__dirname, '../../..', 'secrets/sso-mock');
// Token signing keys are shared by handlers in this process and replaced on restart.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

module.exports = { tenantId, clientId, cloudInstance, browserUrl, redirectUri, certificateDirectory, privateKey, publicKey };
